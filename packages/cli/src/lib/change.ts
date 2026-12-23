import {
	type Dirent,
	existsSync,
	readdirSync,
	rmdirSync,
	rmSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { log } from "@clack/prompts";
import { z } from "zod";
import { sha256 } from "./digest.ts";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { LOCKFILE, pnpmInstall, WORKSPACE_YAML } from "./install.ts";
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
});

const journalSchema = z.object({
	label: z.string(),
	installRoot: z.string().nullable(),
	generated: z.boolean(),
	files: z.record(z.string(), entrySchema),
	dirs: z.array(z.string()),
});

type Entry = z.infer<typeof entrySchema>;
type Journal = z.infer<typeof journalSchema>;

export type Resolution = "report" | "keep" | "restore";

const changeDir = (root: string) => join(root, GENERATED_DIR, "change");
const journalPath = (root: string) => join(changeDir(root), "journal.json");
const lockPath = (root: string) => join(changeDir(root), "lock");
const stagedPath = (root: string) => join(changeDir(root), "staged");

const digestOf = (bytes: Buffer | null) =>
	bytes === null ? null : sha256(bytes);

function readJournal(root: string): Journal | null {
	const raw = readBytes(journalPath(root));
	return raw === null ? null : journalSchema.parse(JSON.parse(raw.toString()));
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
			generated: false,
			files: {},
			dirs: [],
		};
	}

	static begin(root: string, label: string): Change {
		for (const pending of pendingChanges(root)) refuse(pending);
		const release = tryHold(lockPath(root));
		if (release === null) {
			throw new SlotformError(
				`Another command (process ${holderOf(lockPath(root)) ?? "unknown"}) is changing this project. Run this again when it ends; if that process is not Slotform, delete ${lockPath(root)}.`,
				"CHANGE_RUNNING",
			);
		}
		const change = new Change(root, label, release);
		change.save();
		return change;
	}

	private save(): void {
		replaceFile(
			journalPath(this.root),
			JSON.stringify(this.journal),
			`${journalPath(this.root)}.next`,
		);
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

	generate(run: () => void): void {
		const { files } = readLedger(this.root);
		for (const path of [OUTPUTS_FILE, ...Object.keys(files)]) {
			this.track(join(this.root, path));
		}
		this.journal.generated = true;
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
	const generated = join(root, GENERATED_DIR);
	if (existsSync(generated) && readdirSync(generated).length === 0) {
		rmdirSync(generated);
	}
}

function unfinished(
	label: string,
	left: readonly string[],
	reinstall: string | null,
): string {
	return [
		...(left.length > 0
			? [
					`\`slotform ${label}\` is undone except for ${left.join(", ")}: ${left.length === 1 ? "it holds" : "they hold"} content it has no record of writing, so ${left.length === 1 ? "it stays" : "they stay"} as ${left.length === 1 ? "it is" : "they are"}. Run \`slotform recover --keep\` to keep ${left.length === 1 ? "that" : "those"}, or \`slotform recover --force\` to put the original${left.length === 1 ? "" : "s"} back over ${left.length === 1 ? "it" : "them"}.`,
				]
			: []),
		...(reinstall !== null
			? [
					`The files are back, but node_modules is not: ${reinstall} Fix that, then run \`slotform recover\` again.`,
				]
			: []),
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
	const left: string[] = [];
	const ledger = join(root, OUTPUTS_FILE);
	const generated = journal.generated ? readLedger(root).files : {};
	const files = new Map(Object.entries(journal.files));
	for (const path of Object.keys(generated)) {
		const file = join(root, path);
		if (!files.has(file)) files.set(file, { original: null, installed: [] });
	}
	files.delete(ledger);
	if (journal.generated) clearStage(root);

	const putBack = (path: string, original: string | null) => {
		if (original === null) rmSync(path, { force: true });
		else replaceFile(path, Buffer.from(original, "base64"), stagedPath(root));
	};
	for (const [path, entry] of files) {
		const now = readBytes(path);
		const known =
			now === null ||
			isKnown(entry, now) ||
			owns(generated[relative(root, path)], now);
		if (!known && resolution !== "restore") {
			left.push(relative(root, path) || path);
			continue;
		}
		putBack(path, entry.original);
	}
	const outputs = journal.files[ledger];
	if (outputs) putBack(ledger, outputs.original);
	for (const dir of journal.dirs) pruneEmpty(dir);

	if (
		journal.installRoot === null ||
		(left.length > 0 && resolution === "report")
	) {
		return { left, reinstall: null };
	}
	const { installRoot } = journal;
	const lockfile = join(installRoot, LOCKFILE);
	const frozen = left.length === 0 && existsSync(lockfile);
	try {
		pnpmInstall(installRoot, frozen ? ["--frozen-lockfile"] : [], env);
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
		const idle = await holdGenerate(root);
		const { left, reinstall } = (() => {
			try {
				return restore(root, journal, env, resolution);
			} finally {
				idle();
			}
		})();
		if (resolution === "report" && (left.length > 0 || reinstall !== null)) {
			throw new SlotformError(
				unfinished(journal.label, left, reinstall),
				"CHANGE_INCOMPLETE",
			);
		}
		settle(root);
		if (left.length > 0) log.info(`Kept as they are: ${left.join(", ")}`);
		if (reinstall !== null) {
			throw new SlotformError(
				`The files are settled, but node_modules is not: ${reinstall} Run \`pnpm install\` once that is fixed.`,
				"INSTALL_FAILED",
			);
		}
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
