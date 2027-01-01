import {
	type Dirent,
	existsSync,
	lstatSync,
	mkdtempSync,
	readdirSync,
	renameSync,
	rmdirSync,
	rmSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { log } from "@clack/prompts";
import { z } from "zod";
import { sha256 } from "./digest.ts";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { CHANGE_LOCK, GENERATED_DIR } from "./generated-dir.ts";
import {
	LOCKFILE,
	restoreInstall,
	WORKSPACE_YAML,
	workspaceRoot,
} from "./install.ts";
import { holderOf, tryHold } from "./lock.ts";
import {
	clearStage,
	holdGenerate,
	OUTPUTS_FILE,
	owns,
	readLedger,
} from "./outputs.ts";
import { readBytes, replaceFile } from "./replace-file.ts";

const entrySchema = z.object({
	original: z.string().nullable(),
	installed: z.array(z.string().nullable()),
	kept: z.string().nullable().optional(),
});

const journalSchema = z.object({
	label: z.string(),
	installRoot: z.string().nullable(),
	generated: z.string().nullable(),
	files: z.record(z.string(), entrySchema),
	dirs: z.array(z.string()),
	moves: z
		.array(z.object({ from: z.string(), to: z.string(), ino: z.string() }))
		.default([]),
});

type Entry = z.infer<typeof entrySchema>;
type Journal = z.infer<typeof journalSchema>;

export type Resolution = "report" | "keep" | "restore";

const changeDir = (root: string) => join(root, GENERATED_DIR, "change");
const journalPath = (root: string) => join(changeDir(root), "journal.json");
const lockPath = (root: string) => join(root, CHANGE_LOCK);
const stagedPath = (root: string) => join(changeDir(root), "staged");

const digestOf = (bytes: Buffer | null) =>
	bytes === null ? null : sha256(bytes);

function readJournal(root: string): Journal | null {
	const raw = readBytes(journalPath(root));
	return raw === null ? null : journalSchema.parse(JSON.parse(raw.toString()));
}

function saveJournal(root: string, journal: Journal): void {
	const path = journalPath(root);
	replaceFile(path, JSON.stringify(journal), `${path}.next`);
}

function changedRoots(dir: string): string[] {
	const roots: string[] = [];
	for (let at = dir; ; at = dirname(at)) {
		if (existsSync(journalPath(at))) roots.push(at);
		if (existsSync(join(at, WORKSPACE_YAML)) || dirname(at) === at)
			return roots;
	}
}

export interface PendingChange {
	root: string;
	label: string;
	files: string[];
	runningAs: number | null;
}

export function pendingChanges(dir: string): PendingChange[] {
	return changedRoots(dir).flatMap((root) => {
		const journal = readJournal(root);
		return journal === null
			? []
			: [
					{
						root,
						label: journal.label,
						files: Object.keys(journal.files),
						runningAs: holderOf(lockPath(root)),
					},
				];
	});
}

function refuse(change: PendingChange): never {
	if (change.runningAs !== null) {
		throw new SlotformError(
			`\`slotform ${change.label}\` (process ${change.runningAs}) is changing this project. Run this again when it ends; if that process is not Slotform, delete ${lockPath(change.root)}.`,
			"CHANGE_RUNNING",
		);
	}
	throw new SlotformError(
		`An interrupted \`slotform ${change.label}\` left changes to ${change.files
			.map((path) => relative(change.root, path) || path)
			.join(
				", ",
			)}. Run \`slotform recover\` to put them back before using the project again.`,
		"CHANGE_PENDING",
	);
}

export function assertSettled(dir: string): void {
	for (const change of pendingChanges(dir)) {
		if (change.runningAs !== process.ppid) refuse(change);
	}
}

export class Change {
	private readonly root: string;
	private readonly journal: Journal;
	private readonly release: () => void;

	private constructor(root: string, label: string, release: () => void) {
		this.root = root;
		this.release = release;
		this.journal = {
			label,
			installRoot: null,
			generated: null,
			files: {},
			dirs: [],
			moves: [],
		};
	}

	static begin(dir: string, label: string): Change {
		const root = workspaceRoot(dir);
		for (const pending of pendingChanges(dir)) refuse(pending);
		const release = tryHold(lockPath(root));
		if (release === null) {
			throw new SlotformError(
				`Another command (process ${holderOf(lockPath(root)) ?? "unknown"}) is changing this project. Run this again when it ends; if that process is not Slotform, delete ${lockPath(root)}.`,
				"CHANGE_RUNNING",
			);
		}
		try {
			for (const pending of pendingChanges(dir)) refuse(pending);
			const change = new Change(root, label, release);
			change.save();
			return change;
		} catch (error) {
			release();
			throw error;
		}
	}

	private save(): void {
		saveJournal(this.root, this.journal);
	}

	stage(kind: "entry" | "install" = "entry"): string {
		return mkdtempSync(join(changeDir(this.root), `${kind}-`));
	}

	move(from: string, to: string): void {
		if (lstatSync(to, { throwIfNoEntry: false }))
			throw new SlotformError(`Refusing to overwrite ${to}.`, "FILE_CHANGED");
		this.journal.moves.push({
			from,
			to,
			ino: String(lstatSync(from, { bigint: true }).ino),
		});
		this.save();
		renameSync(from, to);
	}

	private track(path: string): Entry {
		const held = this.journal.files[path];
		if (held) return held;
		const entry: Entry = {
			original: readBytes(path)?.toString("base64") ?? null,
			installed: [],
		};
		this.journal.files[path] = entry;
		return entry;
	}

	private assertOurs(path: string, before: string | null | undefined): Entry {
		const entry = this.track(path);
		const now = readBytes(path);
		if (
			!isKnown(entry, now) ||
			(before !== undefined && (now?.toString() ?? null) !== before)
		) {
			throw new SlotformError(
				`${relative(this.root, path) || path} changed while \`slotform ${this.journal.label}\` ran; it keeps your version. Run the command again.`,
				"FILE_CHANGED",
			);
		}
		return entry;
	}

	write(path: string, content: string | Buffer, before?: string | null): void {
		this.assertOurs(path, before).installed.push(sha256(content));
		let parent = dirname(path);
		let created: string | null = null;
		while (!existsSync(parent)) {
			created = parent;
			parent = dirname(parent);
		}
		if (created !== null) this.journal.dirs.push(created);
		this.save();
		replaceFile(path, content, stagedPath(this.root));
	}

	create(path: string, content: string): boolean {
		if (existsSync(path)) return false;
		this.write(path, content, null);
		return true;
	}

	remove(path: string): void {
		this.assertOurs(path, undefined).installed.push(null);
		this.save();
		rmSync(path, { force: true });
	}

	rewrite(paths: readonly string[], run: () => void): void {
		const entries = paths.map((path) => ({
			path,
			entry: this.assertOurs(path, undefined),
		}));
		this.save();
		try {
			run();
		} finally {
			for (const { path, entry } of entries) {
				entry.installed.push(digestOf(readBytes(path)));
			}
			this.save();
		}
	}

	install(
		root: string,
		manifests: readonly string[],
		run: (write: Change["write"]) => void,
	): void {
		for (const path of [...manifests, join(root, WORKSPACE_YAML)]) {
			this.track(path);
		}
		this.journal.installRoot = root;
		this.rewrite([join(root, LOCKFILE)], () =>
			run((path, content, before) => this.write(path, content, before)),
		);
	}

	installed(path: string): string | null {
		const entry = this.journal.files[path];
		return entry?.installed.at(-1) ?? null;
	}

	reinstall(env: NodeJS.ProcessEnv): void {
		this.journal.installRoot = this.root;
		this.save();
		restoreInstall(this.root, env);
	}

	generate(app: string, run: () => void): void {
		const { files } = readLedger(app);
		this.track(join(app, OUTPUTS_FILE));
		for (const [path, owned] of Object.entries(files)) {
			const file = join(app, path);
			const entry = this.track(file);
			const bytes = readBytes(file);
			if (bytes !== null && owns(owned, bytes)) entry.installed.push(null);
		}
		this.journal.generated = app;
		this.save();
		run();
	}

	commit(): void {
		settle(this.root);
		this.release();
	}

	abandon(cause: unknown, env: NodeJS.ProcessEnv): Error {
		const reason = cause instanceof Error ? cause : new Error(String(cause));
		const { left, reinstall } = restore(this.root, this.journal, env, "report");
		if (left.length === 0 && reinstall === null) {
			this.commit();
			return reason;
		}
		this.release();
		return new SlotformError(
			`${reason.message}\n${unfinished(this.journal.label, left, reinstall)}`,
			"CHANGE_INCOMPLETE",
		);
	}
}

function settle(root: string): void {
	rmSync(journalPath(root), { force: true });
	rmSync(changeDir(root), { recursive: true, force: true });
}

function unfinished(
	label: string,
	left: readonly string[],
	reinstall: string | null,
): string {
	return [
		...(left.length > 0
			? [
					`\`slotform ${label}\` left unrecognized edits or deletions untouched: ${left.join(", ")}. Run \`slotform recover --keep\` to keep those changes.`,
				]
			: []),
		...(reinstall !== null
			? [
					`Dependency restoration failed: ${reinstall} Fix that, then run \`slotform recover\` again.`,
				]
			: []),
		"Alternatively, `slotform recover --force` restores all originals for the pending change, discarding even edits previously kept.",
	].join("\n");
}

function pruneEmpty(dir: string): void {
	let entries: Dirent[];
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch (error) {
		if (isErrno(error, "ENOENT", "ENOTDIR")) return;
		throw error;
	}
	for (const entry of entries) {
		if (entry.isDirectory()) pruneEmpty(join(dir, entry.name));
	}
	if (readdirSync(dir).length === 0) rmdirSync(dir);
}

function isKnown(entry: Entry, now: Buffer | null): boolean {
	if (now === null) {
		return entry.original === null || entry.installed.includes(null);
	}
	return (
		now.toString("base64") === entry.original ||
		entry.installed.includes(sha256(now))
	);
}

interface Restored {
	left: string[];
	reinstall: string | null;
}

function restore(
	root: string,
	journal: Journal,
	env: NodeJS.ProcessEnv,
	resolution: Resolution,
): Restored {
	while (journal.moves.length) {
		const move = journal.moves.at(-1);
		if (!move) break;
		const { from, to, ino } = move;
		const source = lstatSync(from, { bigint: true, throwIfNoEntry: false });
		const target = lstatSync(to, { bigint: true, throwIfNoEntry: false });
		if (!source && target?.ino.toString() === ino) renameSync(to, from);
		else if (source?.ino.toString() !== ino || target)
			return {
				left: [],
				reinstall: `Cannot safely restore ${from} from ${to}: the installation changed.`,
			};
		journal.moves.pop();
		saveJournal(root, journal);
	}
	const left: string[] = [];
	const kept: string[] = [];
	const app = journal.generated ?? root;
	const ledger = join(app, OUTPUTS_FILE);
	const generated = journal.generated ? readLedger(app).files : {};
	for (const path of Object.keys(generated)) {
		const file = join(app, path);
		journal.files[file] ??= { original: null, installed: [] };
	}
	if (journal.generated) clearStage(app);

	const putBack = (path: string, original: string | null) => {
		if (original === null) rmSync(path, { force: true });
		else replaceFile(path, Buffer.from(original, "base64"), stagedPath(root));
	};
	for (const [path, entry] of Object.entries(journal.files)) {
		if (path === ledger) continue;
		const now = readBytes(path);
		if (
			resolution !== "restore" &&
			entry.kept !== undefined &&
			entry.kept === digestOf(now)
		) {
			kept.push(path);
			continue;
		}
		const known =
			entry.kept === undefined &&
			(isKnown(entry, now) ||
				(now !== null && owns(generated[relative(app, path)], now)));
		if (!known && resolution === "report") {
			left.push(relative(root, path) || path);
			continue;
		}
		if (!known && resolution === "keep") {
			entry.kept = digestOf(now);
			kept.push(path);
			continue;
		}
		putBack(path, entry.original);
		delete entry.kept;
		entry.installed = [];
	}
	saveJournal(root, journal);
	const outputs = journal.files[ledger];
	if (outputs) putBack(ledger, outputs.original);
	for (const dir of journal.dirs) pruneEmpty(dir);

	if (kept.length > 0) {
		log.info(
			`Kept as they are: ${kept.map((path) => relative(root, path)).join(", ")}`,
		);
	}
	if (journal.installRoot === null || left.length > 0) {
		return { left, reinstall: null };
	}
	try {
		restoreInstall(journal.installRoot, env, kept);
		return { left, reinstall: null };
	} catch (error) {
		return {
			left,
			reinstall: error instanceof Error ? error.message : String(error),
		};
	}
}

async function recoverRoot(
	root: string,
	env: NodeJS.ProcessEnv,
	resolution: Resolution,
): Promise<void> {
	const release = tryHold(lockPath(root));
	const journal = readJournal(root);
	if (release === null || journal === null) {
		release?.();
		for (const pending of pendingChanges(root)) refuse(pending);
		return;
	}
	try {
		const idle = await holdGenerate(journal.generated ?? root);
		const { left, reinstall } = (() => {
			try {
				return restore(root, journal, env, resolution);
			} finally {
				idle();
			}
		})();
		if (left.length > 0 || reinstall !== null) {
			throw new SlotformError(
				unfinished(journal.label, left, reinstall),
				"CHANGE_INCOMPLETE",
			);
		}
		settle(root);
		log.success(`Undid the interrupted \`slotform ${journal.label}\`.`);
	} finally {
		release();
	}
}

export async function recover(
	dir: string,
	env: NodeJS.ProcessEnv,
	resolution: Resolution,
): Promise<void> {
	const roots = changedRoots(dir);
	if (roots.length === 0) log.info("Nothing to recover.");
	for (const root of roots) await recoverRoot(root, env, resolution);
}
