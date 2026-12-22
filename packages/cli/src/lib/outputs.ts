import { createHash } from "node:crypto";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { leaves } from "./inside-project.ts";
import { isRecord } from "./is-record.ts";
import { writeArtifact } from "./write-artifact.ts";

export const OUTPUTS_FILE = `${GENERATED_DIR}/outputs.json`;

export const CLI_STATE = [
	OUTPUTS_FILE,
	`${GENERATED_DIR}/link`,
	`${GENERATED_DIR}/change`,
];

const RESERVED = [
	"package.json",
	"pnpm-lock.yaml",
	"pnpm-workspace.yaml",
	"node_modules",
	".git",
	...CLI_STATE,
];

export interface Output {
	path: string;
	content: string;
	plugin: string;
}

interface Owned {
	plugin: string;
	sha256: string;
	previous?: string;
}

type Ledger = Record<string, Owned>;

export interface PublishReport {
	written: string[];
	removed: string[];
	kept: string[];
	replaced: string[];
}

export class OutputConflictError extends SlotformError {
	constructor(lines: readonly string[], fix: string) {
		super(
			`Generation would overwrite files it does not own:\n${lines.map((l) => `  ${l}`).join("\n")}\n${fix}`,
			"OUTPUT_CONFLICT",
		);
		this.name = "OutputConflictError";
	}
}

const sha256 = (content: string | Buffer) =>
	createHash("sha256").update(content).digest("hex");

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
	let raw: string;
	try {
		raw = readFileSync(join(root, OUTPUTS_FILE), "utf8");
	} catch (error) {
		if (isErrno(error, "ENOENT")) return {};
		throw error;
	}
	const parsed: unknown = JSON.parse(raw);
	if (!isRecord(parsed) || !isRecord(parsed.files)) {
		throw new SlotformError(
			`${OUTPUTS_FILE} is not a Slotform outputs ledger; move it aside and run \`slotform generate --adopt\`.`,
			"OUTPUTS_LEDGER_INVALID",
		);
	}
	return parsed.files as Ledger;
}

async function writeLedger(root: string, ledger: Ledger): Promise<void> {
	const files = Object.fromEntries(
		Object.entries(ledger).sort(([a], [b]) => a.localeCompare(b)),
	);
	await writeArtifact(
		join(root, OUTPUTS_FILE),
		`${JSON.stringify({ files }, null, "\t")}\n`,
	);
}

async function current(root: string, path: string): Promise<string | null> {
	try {
		return await readFile(join(root, path), "utf8");
	} catch (error) {
		if (isErrno(error, "ENOENT", "ENOTDIR")) return null;
		throw error;
	}
}

const ownedBytes = (owned: Owned | undefined, content: string) =>
	owned !== undefined &&
	(sha256(content) === owned.sha256 || sha256(content) === owned.previous);

function normalize(
	root: string,
	outputs: readonly Output[],
	reserved: readonly string[],
): Map<string, Output> {
	const blocked = [...RESERVED, ...reserved].map((p) => canonical(root, p));
	const byPath = new Map<string, Output>();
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
		const prior = byPath.get(path);
		if (prior && prior.content !== content) {
			throw new SlotformError(
				`${prior.plugin} and ${raw.plugin} generate different content for ${path}.`,
				"OUTPUT_CONFLICT",
			);
		}
		byPath.set(path, { path, content, plugin: raw.plugin });
	}
	return byPath;
}

export type OutputState =
	| "current"
	| "missing"
	| "stale"
	| "edited"
	| "unowned";

async function stateOf(
	root: string,
	ledger: Ledger,
	file: Output,
): Promise<OutputState> {
	const disk = await current(root, file.path);
	if (disk === null) return "missing";
	if (disk === file.content) return "current";
	if (ownedBytes(ledger[file.path], disk)) return "stale";
	return ledger[file.path] ? "edited" : "unowned";
}

async function claim(
	root: string,
	ledger: Ledger,
	files: Map<string, Output>,
	adopt: boolean,
): Promise<string[]> {
	const conflicts: string[] = [];
	const replaced: string[] = [];
	for (const file of files.values()) {
		const state = await stateOf(root, ledger, file);
		if (state !== "edited" && state !== "unowned") continue;
		const why =
			state === "edited"
				? "edited since it was generated"
				: "not generated by Slotform";
		if (adopt) replaced.push(file.path);
		else conflicts.push(`${file.path} (${file.plugin}; ${why})`);
	}
	if (conflicts.length > 0) {
		throw new OutputConflictError(
			conflicts,
			"Move your version aside, or run `slotform generate --adopt` to let the plugin replace these files.",
		);
	}
	return replaced;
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

export async function planOutputs(
	root: string,
	outputs: readonly Output[],
	reserved: readonly string[],
): Promise<{ planned: PlannedOutput[]; unplanned: LedgerOutput[] }> {
	const ledger = readLedger(root);
	const files = normalize(root, outputs, reserved);
	const planned = await Promise.all(
		[...files.values()].map(async (file) => ({
			path: file.path,
			plugin: file.plugin,
			state: await stateOf(root, ledger, file),
		})),
	);
	const unplanned = await Promise.all(
		Object.entries(ledger)
			.filter(([path]) => !files.has(path))
			.map(async ([path, owned]) => {
				const disk = await current(root, path);
				const state: LedgerOutput["state"] =
					disk === null
						? "absent"
						: ownedBytes(owned, disk)
							? "owned"
							: "edited";
				return { path, plugin: owned.plugin, state };
			}),
	);
	const byPath = (a: { path: string }, b: { path: string }) =>
		a.path.localeCompare(b.path);
	return { planned: planned.sort(byPath), unplanned: unplanned.sort(byPath) };
}

export async function publishOutputs(
	root: string,
	stages: readonly (() => Promise<readonly Output[]>)[],
	{
		adopt = false,
		reserved = [],
	}: { adopt?: boolean; reserved?: readonly string[] },
): Promise<PublishReport> {
	const before = readLedger(root);
	const ledger: Ledger = { ...before };
	const all = new Map<string, Output>();
	const report: PublishReport = {
		written: [],
		removed: [],
		kept: [],
		replaced: [],
	};

	for (const stage of stages) {
		const files = normalize(root, await stage(), reserved);
		for (const [path, file] of files) {
			const prior = all.get(path);
			if (prior && prior.content !== file.content) {
				throw new SlotformError(
					`${prior.plugin} and ${file.plugin} generate different content for ${path}.`,
					"OUTPUT_CONFLICT",
				);
			}
			all.set(path, file);
		}
		report.replaced.push(...(await claim(root, ledger, files, adopt)));
		for (const file of files.values()) {
			ledger[file.path] = {
				plugin: file.plugin,
				sha256: sha256(file.content),
				...(ledger[file.path] ? { previous: ledger[file.path]?.sha256 } : {}),
			};
		}
		await writeLedger(root, ledger);
		for (const file of files.values()) {
			if (await writeArtifact(join(root, file.path), file.content)) {
				report.written.push(file.path);
			}
		}
	}

	for (const [path, owned] of Object.entries(before)) {
		if (all.has(path)) continue;
		const disk = await current(root, path);
		if (disk !== null) {
			if (ownedBytes(owned, disk)) {
				await rm(join(root, path), { force: true });
				report.removed.push(path);
			} else {
				report.kept.push(path);
			}
		}
		delete ledger[path];
	}
	for (const [path, owned] of Object.entries(ledger)) {
		ledger[path] = { plugin: owned.plugin, sha256: owned.sha256 };
	}
	await writeLedger(root, ledger);
	return report;
}

/** Replaces one generated output between full generations, as a dev watcher does, under the same ownership rule as `slotform generate`. */
export async function writeOutput(
	root: string,
	path: string,
	content: string,
	plugin: string,
): Promise<boolean> {
	const ledger = readLedger(root);
	const files = normalize(root, [{ path, content, plugin }], []);
	await claim(root, ledger, files, false);
	const [file] = files.values();
	if (!file) return false;
	ledger[file.path] = { plugin, sha256: sha256(file.content) };
	await writeLedger(root, ledger);
	return writeArtifact(join(root, file.path), file.content);
}

/** Replaces every generated output under `prefix` with `outputs`, as a watcher that owns a directory of generated files does: new and changed files are written, owned files no longer produced are removed. */
export async function writeOutputGroup(
	root: string,
	prefix: string,
	outputs: readonly Output[],
): Promise<void> {
	const ledger = readLedger(root);
	const files = normalize(root, outputs, []);
	const scope = canonical(root, prefix);
	await claim(root, ledger, files, false);
	for (const [path, owned] of Object.entries(ledger)) {
		if (!path.startsWith(`${scope}/`) || files.has(path)) continue;
		const disk = await current(root, path);
		if (disk !== null && ownedBytes(owned, disk)) {
			await rm(join(root, path), { force: true });
		}
		delete ledger[path];
	}
	for (const file of files.values()) {
		ledger[file.path] = { plugin: file.plugin, sha256: sha256(file.content) };
	}
	await writeLedger(root, ledger);
	for (const file of files.values()) {
		await writeArtifact(join(root, file.path), file.content);
	}
}
