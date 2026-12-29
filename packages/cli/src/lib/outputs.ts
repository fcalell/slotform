import { existsSync, realpathSync, rmSync } from "node:fs";
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import type { GeneratedFile } from "../specs.ts";
import { sha256 } from "./digest.ts";
import { SlotformError } from "./errors.ts";
import { CHANGE_LOCK, GENERATED_DIR } from "./generated-dir.ts";
import { leaves } from "./inside-project.ts";
import { holderOf, tryHold } from "./lock.ts";
import { moveInto, readBytes, replaceFile } from "./replace-file.ts";

export const OUTPUTS_FILE = `${GENERATED_DIR}/outputs.json`;

const STAGE = `${GENERATED_DIR}/stage`;
const LOCK = `${GENERATED_DIR}/generate.lock`;

const RESERVED = [
	"package.json",
	"pnpm-lock.yaml",
	"pnpm-workspace.yaml",
	"node_modules",
	".git",
	OUTPUTS_FILE,
	CHANGE_LOCK,
	STAGE,
	LOCK,
	`${GENERATED_DIR}/link`,
	`${GENERATED_DIR}/change`,
];

const WAIT_MS = 30_000;
const POLL_MS = 50;

export interface Output extends GeneratedFile {
	plugin: string;
}

const ownedSchema = z.object({
	plugin: z.string(),
	sha256: z.string(),
	rewritten: z.boolean().optional(),
	previous: z.array(z.string()).optional(),
});

const ledgerSchema = z.object({
	generation: z.string().optional(),
	files: z.record(z.string(), ownedSchema),
});

type Owned = z.infer<typeof ownedSchema>;
type Files = Record<string, Owned>;
type Ledger = z.infer<typeof ledgerSchema>;

export interface PublishReport {
	written: string[];
	removed: string[];
	kept: string[];
	replaced: string[];
}

export class OutputConflictError extends SlotformError {
	constructor(lines: readonly string[]) {
		super(
			`Generation would overwrite files it does not own:\n${lines.map((l) => `  ${l}`).join("\n")}\nMove your version aside, or run \`slotform generate --adopt\` to let the plugin replace these files.`,
			"OUTPUT_CONFLICT",
		);
		this.name = "OutputConflictError";
	}
}

export class GenerationError extends SlotformError {
	constructor(message: string) {
		super(message, "GENERATION_INCOMPLETE");
		this.name = "GenerationError";
	}
}

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

function canonical(root: string, path: string): string {
	const absolute = resolve(root, path);
	let existing = absolute;
	while (!existsSync(existing)) existing = dirname(existing);
	const real = join(realpathSync(existing), relative(existing, absolute));
	const rel = relative(realpathSync(root), real);
	if (rel === "" || leaves(rel)) {
		throw new SlotformError(
			`Refusing output "${path}": it resolves outside the project (${root}).`,
			"PATH_OUTSIDE_PROJECT",
		);
	}
	return rel.split(sep).join(posix.sep);
}

export function readLedger(root: string): Ledger {
	const raw = readBytes(join(root, OUTPUTS_FILE));
	if (raw === null) return { files: {} };
	let parsed: unknown;
	try {
		parsed = JSON.parse(raw.toString());
	} catch {
		parsed = null;
	}
	const ledger = ledgerSchema.safeParse(parsed);
	if (!ledger.success) {
		throw new SlotformError(
			`${OUTPUTS_FILE} is not a Slotform outputs ledger; move it aside and run \`slotform generate --adopt\`.`,
			"OUTPUTS_LEDGER_INVALID",
		);
	}
	return ledger.data;
}

function generationOf(files: Files): string {
	return sha256(
		Object.entries(files)
			.sort(([a], [b]) => byText(a, b))
			.map(([path, owned]) => `${path}\0${owned.sha256}\n`)
			.join(""),
	);
}

function writeLedger(root: string, files: Files, complete: boolean): void {
	const sorted = Object.fromEntries(
		Object.entries(files).sort(([a], [b]) => byText(a, b)),
	);
	const ledger: Ledger = {
		...(complete ? { generation: generationOf(files) } : {}),
		files: sorted,
	};
	replaceFile(
		join(root, OUTPUTS_FILE),
		`${JSON.stringify(ledger, null, "\t")}\n`,
		join(root, STAGE, "ledger"),
	);
}

export function owns(owned: Owned | undefined, bytes: Buffer): boolean {
	if (owned === undefined) return false;
	if (owned.rewritten) return true;
	const digest = sha256(bytes);
	return digest === owned.sha256 || (owned.previous?.includes(digest) ?? false);
}

function changedOutputs(root: string, files: Files): string[] {
	return Object.entries(files)
		.filter(([path, owned]) => {
			const bytes = readBytes(join(root, path));
			return bytes === null || sha256(bytes) !== owned.sha256;
		})
		.map(([path]) => path);
}

/** Waits for a generation in progress, then says whether the project's last one completed. A dev server asks it before it serves. */
export async function generationSettled(root: string): Promise<boolean> {
	const until = Date.now() + WAIT_MS;
	while (holderOf(join(root, LOCK)) !== null) {
		if (Date.now() > until) return false;
		await sleep(POLL_MS);
	}
	return readLedger(root).generation !== undefined;
}

/** The completed generation the project's files belong to: an id its files' digests make. Throws while one is being written, when the last one did not complete, when a file is not the one it wrote, and when it is no longer `expected`. Whatever reads generated files asks before it starts, and again with that id when it ends. */
export function completedGeneration(root: string, expected?: string): string {
	const holder = holderOf(join(root, LOCK));
	if (holder !== null) {
		throw new GenerationError(
			`Process ${holder} is generating this project's files; run this again when it ends.`,
		);
	}
	const { generation, files } = readLedger(root);
	if (generation === undefined) {
		throw new GenerationError(
			"The project's generated files are not one completed generation: run `slotform generate`.",
		);
	}
	const changed = changedOutputs(root, files);
	if (changed.length > 0) {
		throw new GenerationError(
			`${changed.join(", ")} changed after generation wrote ${changed.length === 1 ? "it" : "them"}: run \`slotform generate\`.`,
		);
	}
	if (expected !== undefined && generation !== expected) {
		throw new GenerationError(
			"The project was generated again while its files were being read; run this again.",
		);
	}
	return generation;
}

export async function holdGenerate(root: string): Promise<() => void> {
	const file = join(root, LOCK);
	const until = Date.now() + WAIT_MS;
	for (;;) {
		const release = tryHold(file);
		if (release !== null) return release;
		if (Date.now() > until) {
			throw new SlotformError(
				`Another \`slotform generate\` (process ${holderOf(file) ?? "unknown"}) is writing this project's files. Run this again when it ends; if none is running, delete ${file}.`,
				"GENERATE_BUSY",
			);
		}
		await sleep(POLL_MS);
	}
}

function normalize(
	root: string,
	outputs: readonly Output[],
	reserved: readonly string[],
	into = new Map<string, Output>(),
): Map<string, Output> {
	const blocked = [...RESERVED, ...reserved].map((p) => canonical(root, p));
	const files = new Map<string, Output>();
	for (const raw of outputs) {
		const path = canonical(root, raw.path);
		const content = raw.content.endsWith("\n")
			? raw.content
			: `${raw.content}\n`;
		const hit = blocked.find((b) => path === b || path.startsWith(`${b}/`));
		if (hit !== undefined) {
			throw new SlotformError(
				`${raw.plugin} generates ${path}, which is ${hit === path ? "" : `inside ${hit}, `}reserved for the app or the CLI.`,
				"OUTPUT_RESERVED",
			);
		}
		const prior = into.get(path);
		if (prior && prior.content !== content) {
			throw new SlotformError(
				`${prior.plugin} and ${raw.plugin} generate different content for ${path}.`,
				"OUTPUT_CONFLICT",
			);
		}
		const file = { ...raw, path, content };
		into.set(path, file);
		files.set(path, file);
	}
	return files;
}

export type OutputState =
	"current" | "missing" | "stale" | "edited" | "unowned";

function stateOf(root: string, files: Files, file: Output): OutputState {
	const disk = readBytes(join(root, file.path));
	if (disk === null) return "missing";
	if (disk.equals(Buffer.from(file.content))) return "current";
	if (file.rewritten || owns(files[file.path], disk)) return "stale";
	return files[file.path] ? "edited" : "unowned";
}

function claim(
	root: string,
	owned: Files,
	files: Iterable<Output>,
	adopt: boolean,
): string[] {
	const foreign = [...files].flatMap((file) => {
		const state = stateOf(root, owned, file);
		return state === "edited" || state === "unowned" ? [{ file, state }] : [];
	});
	if (foreign.length > 0 && !adopt) {
		throw new OutputConflictError(
			foreign.map(
				({ file, state }) =>
					`${file.path} (${file.plugin}; ${state === "edited" ? "edited since it was generated" : "not generated by Slotform"})`,
			),
		);
	}
	return foreign.map(({ file }) => file.path);
}

export function clearStage(root: string): void {
	rmSync(join(root, STAGE), { recursive: true, force: true });
}

class Generation {
	readonly owned: Files;
	readonly before: Ledger;
	readonly written: string[] = [];
	private readonly intact: Map<string, Buffer> | null;
	private readonly root: string;
	private readonly displaced = new Map<string, Buffer>();

	constructor(root: string) {
		this.root = root;
		this.before = readLedger(root);
		this.owned = { ...this.before.files };
		clearStage(root);
		this.intact =
			this.before.generation === undefined ||
			changedOutputs(root, this.before.files).length > 0
				? null
				: new Map(
						Object.keys(this.before.files).flatMap((path) => {
							const bytes = readBytes(join(root, path));
							return bytes === null ? [] : [[path, bytes] as const];
						}),
					);
	}

	private own(file: Output): void {
		const held = this.owned[file.path];
		const digest = sha256(file.content);
		const previous = [
			...new Set(held ? [held.sha256, ...(held.previous ?? [])] : []),
		].filter((d) => d !== digest);
		this.owned[file.path] = {
			plugin: file.plugin,
			sha256: digest,
			...(file.rewritten ? { rewritten: true } : {}),
			...(previous.length > 0 ? { previous } : {}),
		};
	}

	async install(files: Iterable<Output>, adopt: boolean): Promise<string[]> {
		const all = [...files];
		const replaced = claim(this.root, this.owned, all, adopt);
		for (const { path } of all) {
			if (Object.hasOwn(this.before.files, path) && !replaced.includes(path))
				continue;
			const bytes = readBytes(join(this.root, path));
			if (bytes !== null) this.displaced.set(path, bytes);
		}
		const staged = await Promise.all(
			all.map(async (file, index) => {
				const path = join(this.root, STAGE, String(index));
				await mkdir(dirname(path), { recursive: true });
				await writeFile(path, file.content, { flush: true });
				if (readBytes(path)?.toString() !== file.content) {
					throw new SlotformError(
						`${file.path} was not staged as ${file.plugin} generated it.`,
						"OUTPUT_NOT_STAGED",
					);
				}
				return { file, path };
			}),
		);
		for (const file of all) this.own(file);
		writeLedger(this.root, this.owned, false);
		for (const { file, path } of staged) {
			const state = stateOf(this.root, this.owned, file);
			if (state === "current") continue;
			const disk = readBytes(join(this.root, file.path));
			const known =
				state === "missing" ||
				state === "stale" ||
				(disk !== null && this.displaced.get(file.path)?.equals(disk));
			if (!known) claim(this.root, this.owned, [file], false);
			moveInto(path, join(this.root, file.path));
			this.written.push(file.path);
		}
		return replaced;
	}

	async drop(path: string): Promise<"removed" | "kept" | "absent"> {
		const disk = readBytes(join(this.root, path));
		const mine = disk !== null && owns(this.owned[path], disk);
		if (mine) await rm(join(this.root, path), { force: true });
		delete this.owned[path];
		return disk === null ? "absent" : mine ? "removed" : "kept";
	}

	complete(written: (path: string) => boolean): void {
		const files = Object.fromEntries(
			Object.entries(this.owned).map(([path, { previous: _, ...owned }]) => [
				path,
				owned,
			]),
		);
		const changed = changedOutputs(this.root, files).filter(written);
		if (changed.length > 0) {
			throw new GenerationError(
				`${changed.join(", ")} changed while the project was generated; run \`slotform generate\` again.`,
			);
		}
		writeLedger(this.root, files, true);
	}

	suspend(): void {
		writeLedger(this.root, this.owned, false);
	}

	undo(): void {
		if (this.intact === null) return;
		for (const path of new Set([
			...Object.keys(this.owned),
			...this.intact.keys(),
		])) {
			const file = join(this.root, path);
			const disk = readBytes(file);
			const original =
				this.intact.get(path) ?? this.displaced.get(path) ?? null;
			if (disk === null ? original === null : original?.equals(disk)) continue;
			if (disk !== null && !owns(this.owned[path], disk)) continue;
			if (original === null) rmSync(file, { force: true });
			else replaceFile(file, original, join(this.root, STAGE, "undo"));
		}
		const restored = changedOutputs(this.root, this.before.files).length === 0;
		writeLedger(this.root, this.before.files, restored);
	}

	close(): void {
		clearStage(this.root);
	}
}

async function generation<T>(
	root: string,
	run: (current: Generation) => Promise<T>,
): Promise<T> {
	const release = await holdGenerate(root);
	try {
		const current = new Generation(root);
		try {
			return await run(current);
		} catch (error) {
			current.undo();
			throw error;
		} finally {
			current.close();
		}
	} finally {
		release();
	}
}

export interface PlannedOutput {
	path: string;
	plugin: string;
	state: OutputState;
}

export interface LedgerOutput {
	path: string;
	plugin: string;
	state: "owned" | "edited" | "absent";
}

export function planOutputs(
	root: string,
	outputs: readonly Output[],
	reserved: readonly string[],
): { planned: PlannedOutput[]; unplanned: LedgerOutput[] } {
	const { files: owned } = readLedger(root);
	const files = normalize(root, outputs, reserved);
	const planned = [...files.values()].map((file) => ({
		path: file.path,
		plugin: file.plugin,
		state: stateOf(root, owned, file),
	}));
	const unplanned = Object.entries(owned)
		.filter(([path]) => !files.has(path))
		.map(([path, entry]): LedgerOutput => {
			const disk = readBytes(join(root, path));
			return {
				path,
				plugin: entry.plugin,
				state:
					disk === null ? "absent" : owns(entry, disk) ? "owned" : "edited",
			};
		});
	const byPath = (a: { path: string }, b: { path: string }) =>
		byText(a.path, b.path);
	return { planned: planned.sort(byPath), unplanned: unplanned.sort(byPath) };
}

export async function publishOutputs(
	root: string,
	first: readonly Output[],
	late: () => Promise<readonly Output[]>,
	{
		adopt = false,
		reserved = [],
	}: { adopt?: boolean; reserved?: readonly string[] },
): Promise<PublishReport> {
	return generation(root, async (current) => {
		const all = new Map<string, Output>();
		const install = async (outputs: readonly Output[]) =>
			current.install(normalize(root, outputs, reserved, all).values(), adopt);
		const replaced = [
			...(await install(first)),
			...(await install(await late())),
		];
		const removed: string[] = [];
		const kept: string[] = [];
		for (const path of Object.keys(current.before.files)) {
			if (all.has(path)) continue;
			const outcome = await current.drop(path);
			if (outcome === "removed") removed.push(path);
			if (outcome === "kept") kept.push(path);
		}
		current.complete(() => true);
		return { written: current.written, removed, kept, replaced };
	});
}

async function amend(
	root: string,
	outputs: readonly Output[],
	obsolete: (path: string) => boolean,
): Promise<void> {
	await generation(root, async (current) => {
		const files = normalize(root, outputs, []);
		await current.install(files.values(), false);
		for (const path of Object.keys(current.before.files)) {
			if (obsolete(path) && !files.has(path)) await current.drop(path);
		}
		if (current.before.generation === undefined) current.suspend();
		else current.complete((path) => files.has(path));
	});
}

/** Replaces one generated output between full generations, as a dev watcher does, under the same ownership rule as `slotform generate`. */
export async function writeOutput(
	root: string,
	path: string,
	content: string,
	plugin: string,
): Promise<void> {
	await amend(root, [{ path, content, plugin }], () => false);
}

/** Replaces every generated output under `prefix` with `outputs`, as a watcher that owns a directory of generated files does: new and changed files are written, owned files no longer produced are removed. */
export async function writeOutputGroup(
	root: string,
	prefix: string,
	outputs: readonly Output[],
): Promise<void> {
	const scope = canonical(root, prefix);
	await amend(root, outputs, (path) => path.startsWith(`${scope}/`));
}
