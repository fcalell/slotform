import { createHash } from "node:crypto";
import {
	type Dirent,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	renameSync,
	rmdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { log } from "@clack/prompts";
import { z } from "zod";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { LOCKFILE, pnpmInstall, WORKSPACE_YAML } from "./install.ts";
import { OUTPUTS_FILE, readLedger } from "./outputs.ts";

const journalSchema = z.object({
	label: z.string(),
	installRoot: z.string().nullable(),
	files: z.record(
		z.string(),
		z.object({
			original: z.string().nullable(),
			written: z.string().nullable().optional(),
		}),
	),
	dirs: z.array(z.string()).optional(),
});

type Journal = z.infer<typeof journalSchema>;

const sha256 = (content: Buffer | string) =>
	createHash("sha256").update(content).digest("hex");

export function journalPath(root: string): string {
	return join(root, GENERATED_DIR, "change", "journal.json");
}

function readBytes(path: string): Buffer | null {
	try {
		return readFileSync(path);
	} catch (error) {
		if (isErrno(error, "ENOENT", "ENOTDIR")) return null;
		throw error;
	}
}

function readJournal(root: string): Journal | null {
	const raw = readBytes(journalPath(root));
	return raw === null ? null : journalSchema.parse(JSON.parse(raw.toString()));
}

export function pendingChange(
	root: string,
): { label: string; files: string[] } | null {
	const journal = readJournal(root);
	return journal && { label: journal.label, files: Object.keys(journal.files) };
}

export function assertNoPendingChange(root: string): void {
	const journal = readJournal(root);
	if (!journal) return;
	throw new SlotformError(
		`An interrupted \`slotform ${journal.label}\` left changes to ${Object.keys(
			journal.files,
		)
			.map((p) => relative(root, p) || p)
			.join(
				", ",
			)}. Run \`slotform recover\` to put them back before changing the project again.`,
		"CHANGE_PENDING",
	);
}

export class Change {
	private readonly root: string;
	private readonly journal: Journal;

	private constructor(root: string, journal: Journal) {
		this.root = root;
		this.journal = journal;
	}

	static begin(root: string, label: string): Change {
		assertNoPendingChange(root);
		const change = new Change(root, { label, installRoot: null, files: {} });
		change.save();
		return change;
	}

	private save(): void {
		const path = journalPath(this.root);
		mkdirSync(dirname(path), { recursive: true });
		const temp = `${path}.${process.pid}.tmp`;
		writeFileSync(temp, JSON.stringify(this.journal));
		renameSync(temp, path);
	}

	track(path: string): void {
		if (Object.hasOwn(this.journal.files, path)) return;
		const bytes = readBytes(path);
		this.journal.files[path] = {
			original: bytes === null ? null : bytes.toString("base64"),
		};
		this.save();
	}

	write(path: string, content: string): void {
		this.track(path);
		const entry = this.journal.files[path];
		if (entry) entry.written = sha256(content);
		let parent = dirname(path);
		let created: string | null = null;
		while (!existsSync(parent)) {
			created = parent;
			parent = dirname(parent);
		}
		if (created !== null) {
			this.journal.dirs = [...(this.journal.dirs ?? []), created];
		}
		this.save();
		mkdirSync(dirname(path), { recursive: true });
		writeFileSync(path, content);
	}

	create(path: string, content: string): boolean {
		if (existsSync(path)) return false;
		this.write(path, content);
		return true;
	}

	install(root: string, manifests: readonly string[], run: () => void): void {
		for (const file of [
			...manifests,
			join(root, LOCKFILE),
			join(root, WORKSPACE_YAML),
		]) {
			this.track(file);
		}
		this.journal.installRoot = root;
		this.save();
		const files = [
			...manifests,
			join(root, LOCKFILE),
			join(root, WORKSPACE_YAML),
		];
		const settle = () => {
			for (const file of files) {
				const entry = this.journal.files[file];
				const bytes = readBytes(file);
				if (entry) entry.written = bytes === null ? null : sha256(bytes);
			}
			this.save();
		};
		for (const file of files) {
			const entry = this.journal.files[file];
			if (entry) delete entry.written;
		}
		this.save();
		try {
			run();
		} finally {
			settle();
		}
	}

	generate(run: () => void): void {
		for (const path of [OUTPUTS_FILE, ...Object.keys(readLedger(this.root))])
			this.track(join(this.root, path));
		run();
	}

	settled = false;

	commit(): void {
		rmSync(dirname(journalPath(this.root)), { recursive: true, force: true });
		const generated = join(this.root, GENERATED_DIR);
		if (existsSync(generated) && readdirSync(generated).length === 0) {
			rmdirSync(generated);
		}
		this.settled = true;
	}

	abandon(cause: unknown, env: NodeJS.ProcessEnv): Error {
		const reason = cause instanceof Error ? cause : new Error(String(cause));
		const left = restore(this.root, this.journal, env);
		if (left.length === 0) {
			this.commit();
			return reason;
		}
		return new SlotformError(
			`${reason.message}\nThe change was undone except for ${left.join(", ")}, which changed after this command wrote them and keep their current content. The record stays in ${relative(this.root, journalPath(this.root))}; run \`slotform recover\` once you have decided.`,
			"CHANGE_INCOMPLETE",
		);
	}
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

function restore(
	root: string,
	journal: Journal,
	env: NodeJS.ProcessEnv,
): string[] {
	const left: string[] = [];
	if (Object.hasOwn(journal.files, join(root, OUTPUTS_FILE)))
		for (const [path, owned] of Object.entries(readLedger(root))) {
			const file = join(root, path);
			if (Object.hasOwn(journal.files, file)) continue;
			const now = readBytes(file);
			if (now !== null && sha256(now) === owned.sha256)
				rmSync(file, { force: true });
		}
	for (const [path, entry] of Object.entries(journal.files)) {
		const now = readBytes(path);
		const ours =
			entry.written === undefined ||
			(now === null ? entry.written === null : sha256(now) === entry.written) ||
			(entry.original === null
				? now === null
				: now?.toString("base64") === entry.original);
		if (!ours) {
			left.push(relative(root, path) || path);
			continue;
		}
		if (entry.original === null) rmSync(path, { force: true });
		else writeFileSync(path, Buffer.from(entry.original, "base64"));
	}
	for (const dir of journal.dirs ?? []) pruneEmpty(dir);
	if (journal.installRoot && left.length === 0) {
		const frozen = existsSync(join(journal.installRoot, LOCKFILE));
		try {
			pnpmInstall(
				journal.installRoot,
				frozen ? ["--frozen-lockfile"] : [],
				env,
			);
		} catch (error) {
			left.push(
				`node_modules (reinstall failed: ${error instanceof Error ? error.message : String(error)}; run pnpm install)`,
			);
		}
	}
	return left;
}

export function recover(
	root: string,
	env: NodeJS.ProcessEnv,
	force: boolean,
): void {
	const journal = readJournal(root);
	if (!journal) {
		log.info("Nothing to recover.");
		return;
	}
	const left = restore(
		root,
		force
			? {
					...journal,
					files: Object.fromEntries(
						Object.entries(journal.files).map(([p, e]) => [
							p,
							{ original: e.original },
						]),
					),
				}
			: journal,
		env,
	);
	if (left.length > 0) {
		throw new SlotformError(
			`Restored everything except ${left.join(", ")}, which changed after \`slotform ${journal.label}\` wrote them. Keep your edits and run \`slotform recover --force\` to put the originals back over them anyway, or resolve them by hand.`,
			"CHANGE_INCOMPLETE",
		);
	}
	rmSync(dirname(journalPath(root)), { recursive: true, force: true });
	log.success(`Undid the interrupted \`slotform ${journal.label}\`.`);
}
