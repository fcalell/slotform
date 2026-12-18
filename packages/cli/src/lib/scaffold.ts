import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { log } from "@clack/prompts";
import type { ScaffoldSpec } from "../ast/index.ts";
import { gitignoreTemplate } from "../templates/gitignore.ts";
import type { Change } from "./change.ts";
import { SlotformError } from "./errors.ts";
import { insideProject } from "./inside-project.ts";
import { isRecord } from "./is-record.ts";

export function writeIfMissingString(path: string, content: string): boolean {
	if (existsSync(path)) {
		log.info(`${path} already exists, skipping`);
		return false;
	}
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, content);
	return true;
}

export async function createScaffolds(
	change: Change,
	specs: readonly ScaffoldSpec[],
	cwd: string,
): Promise<{ created: string[]; edited: string[] }> {
	const seen = new Map<string, string>();
	for (const spec of specs) {
		const prior = seen.get(spec.target);
		if (prior !== undefined) {
			throw new SlotformError(
				`${prior} and ${spec.plugin} both scaffold ${spec.target}.`,
				"SCAFFOLD_CONFLICT",
			);
		}
		seen.set(spec.target, spec.plugin);
	}
	const created: string[] = [];
	const edited: string[] = [];
	for (const spec of specs) {
		const target = insideProject(cwd, spec.target);
		if (existsSync(target)) {
			const current = readFileSync(target, "utf8");
			const next = spec.amend?.(current) ?? null;
			if (next !== null && next !== current) {
				change.write(target, next);
				edited.push(spec.target);
			}
			continue;
		}
		const content = spec.source
			? await readFile(spec.source, "utf8")
			: spec.content;
		if (change.create(target, content)) created.push(spec.target);
	}
	return { created, edited };
}

export function announceCreated(created: readonly string[]): void {
	if (created.length > 0) {
		log.success(`Created: ${created.join(", ")}`);
	}
}

export function gitignoreWith(
	existing: string | null,
	entries: readonly string[],
): string | null {
	const content = existing ?? gitignoreTemplate();
	const lines = new Set(content.split("\n").map((line) => line.trim()));
	const missing = entries.filter((e) => !lines.has(e));
	if (existing !== null && missing.length === 0) return null;
	return missing.length > 0 ? `${content}\n${missing.join("\n")}\n` : content;
}

export interface PackageJsonPatch {
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	scripts?: Record<string, string>;
	fields?: Record<string, unknown>;
	drop?: readonly string[];
}

const DEPENDENCY_FIELDS = ["dependencies", "devDependencies"] as const;

export function readPackageJson(cwd: string): Record<string, unknown> {
	const path = join(cwd, "package.json");
	const pkg: unknown = JSON.parse(readFileSync(path, "utf-8"));
	if (!isRecord(pkg)) {
		throw new SlotformError(`${path} is not a JSON object.`, "SCAFFOLD");
	}
	return pkg;
}

export function patchedPackageJson(
	pkg: Record<string, unknown>,
	patch: PackageJsonPatch,
): Record<string, unknown> {
	const next = structuredClone(pkg);
	const entries = (field: string): Record<string, unknown> => {
		const value = next[field];
		return isRecord(value) ? value : {};
	};
	const declared = (name: string) =>
		DEPENDENCY_FIELDS.some((f) => name in entries(f));

	for (const field of [...DEPENDENCY_FIELDS, "scripts"] as const) {
		const additions = Object.entries(patch[field] ?? {}).filter(([name]) =>
			field === "scripts" ? !(name in entries(field)) : !declared(name),
		);
		if (additions.length === 0) continue;
		const merged = [...Object.entries(entries(field)), ...additions];
		if (field !== "scripts") merged.sort(([a], [b]) => a.localeCompare(b));
		next[field] = Object.fromEntries(merged);
	}
	const drop = patch.drop ?? [];
	for (const field of DEPENDENCY_FIELDS) {
		if (drop.length === 0 || !isRecord(next[field])) continue;
		const kept = Object.entries(entries(field)).filter(
			([name]) => !drop.includes(name),
		);
		if (kept.length === 0) delete next[field];
		else next[field] = Object.fromEntries(kept);
	}
	for (const [key, value] of Object.entries(patch.fields ?? {})) {
		if (!(key in next)) next[key] = value;
	}
	return next;
}

export const packageJsonText = (pkg: Record<string, unknown>) =>
	`${JSON.stringify(pkg, null, "\t")}\n`;
