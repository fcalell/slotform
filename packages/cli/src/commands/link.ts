import { existsSync, realpathSync, rmdirSync, rmSync } from "node:fs";
import { join, sep } from "node:path";
import { log } from "@clack/prompts";
import { z } from "zod";
import { Change } from "../lib/change.ts";
import { sha256 } from "../lib/digest.ts";
import { isErrno } from "../lib/errno.ts";
import { SlotformError } from "../lib/errors.ts";
import { GENERATED_DIR, VITE_CACHE_DIR } from "../lib/generated-dir.ts";
import {
	installRoot,
	linkBackup,
	recordPath,
	slotformWorkspaceRoot,
	workspaceProjects,
} from "../lib/install.ts";
import { stalePackages, subscribe } from "../lib/link-build.ts";
import {
	consumers,
	deactivate,
	type Installation,
	install,
	installation,
} from "../lib/link-install.ts";
import { readManifest } from "../lib/manifest.ts";
import type { PackageNode } from "../lib/package-graph.ts";
import { readBytes } from "../lib/replace-file.ts";
export const STORYBOOK_CACHE_DIR = "node_modules/.cache/storybook";

function clearOptimizerCaches(apps: readonly string[]): void {
	for (const dir of apps) {
		for (const cache of [
			join(dir, GENERATED_DIR, VITE_CACHE_DIR),
			join(dir, STORYBOOK_CACHE_DIR),
		]) {
			rmSync(cache, { recursive: true, force: true });
		}
	}
}

function dropEmptyGenerated(dirs: readonly string[]): void {
	for (const dir of dirs) {
		try {
			rmdirSync(join(dir, GENERATED_DIR));
		} catch (error) {
			if (!isErrno(error, "ENOENT", "ENOTEMPTY", "EEXIST")) throw error;
		}
	}
}

const legacy = z.object({
	checkout: z.string(),
	files: z.record(
		z
			.string()
			.refine(
				(path) => !path.startsWith("/") && !path.split(sep).includes(".."),
			),
		z.object({
			original: z.string().nullable(),
			linked: z.string().nullable(),
		}),
	),
});

function restoreLegacy(root: string, change: Change) {
	const path = recordPath(root);
	const bytes = readBytes(path);
	if (!bytes || installation(root)) return false;
	const record = legacy.parse(JSON.parse(bytes.toString()));
	for (const [file, entry] of Object.entries(record.files)) {
		const target = join(root, file);
		const current = readBytes(target);
		let original =
			entry.original === null
				? null
				: Buffer.from(entry.original, "base64").toString();
		if ((current ? sha256(current) : null) !== entry.linked) {
			const edited = () =>
				new SlotformError(
					`${file} changed since linking. Resolve the edits against ${path} before migrating.`,
					"LINK_EDITED",
				);
			if (!current || !original || !file.endsWith("package.json"))
				throw edited();
			const pkg = readManifest(target);
			const before = z
				.looseObject({ scripts: z.record(z.string(), z.string()).optional() })
				.parse(JSON.parse(original));
			const format = (value: unknown) =>
				`${JSON.stringify(value, null, "\t")}\n`;
			if (sha256(format({ ...pkg, scripts: before.scripts })) !== entry.linked)
				throw edited();
			original = format({ ...JSON.parse(original), scripts: pkg.scripts });
		}
		if (original === null) change.remove(target);
		else change.write(target, original, current?.toString() ?? null);
	}
	return true;
}

export function refresh(
	root: string,
	checkout: string,
	projects: string[],
	packages: Installation["packages"],
	env: NodeJS.ProcessEnv,
) {
	const change = Change.begin(root, "link");

	try {
		const migrated = restoreLegacy(root, change);
		const info = install(root, checkout, projects, packages, env, change);
		if (migrated) change.write(join(linkBackup(root), "migrated"), "");
		change.write(recordPath(root), JSON.stringify(info));
		clearOptimizerCaches(projects.map((dir) => join(root, dir)));
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
}

export async function link(cwd: string, path: string, env: NodeJS.ProcessEnv) {
	if (slotformWorkspaceRoot(cwd, env) !== null)
		throw new SlotformError(
			"A Slotform workspace already uses workspace dependencies.",
			"LINK_FAILED",
		);
	const checkout = realpathSync(path);
	const root = installRoot(cwd, env);
	const { names, projects } = consumers(root, env);
	const packages = await new Promise<Installation["packages"]>(
		(resolve, reject) => {
			const close = subscribe(checkout, names, env, "once", (message) => {
				close();
				if ("error" in message)
					reject(new SlotformError(message.error, "LINK_FAILED"));
				else resolve(message.packages);
			});
		},
	);
	refresh(root, checkout, projects, packages, env);
	log.success(
		`Linked ${root} to ${checkout}. Development follows checkout changes automatically.`,
	);
}

export function unlink(cwd: string, env: NodeJS.ProcessEnv) {
	const root = installRoot(cwd, env);
	const projects = workspaceProjects(root, env);
	const info = installation(root);
	if (!existsSync(recordPath(root)))
		throw new SlotformError("The app is not linked.", "NOT_LINKED");
	const change = Change.begin(root, "unlink");

	try {
		if (info) deactivate(root, info, change);
		if (
			restoreLegacy(root, change) ||
			existsSync(join(linkBackup(root), "migrated"))
		)
			change.reinstall(env);
		change.remove(recordPath(root));
		clearOptimizerCaches(projects);
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
	rmSync(linkBackup(root), { recursive: true, force: true });
	dropEmptyGenerated([...new Set([root, ...projects])]);
	log.success("Unlinked; restored the original installation.");
}

export function linkState(
	root: string,
	installed: readonly PackageNode[],
	env: NodeJS.ProcessEnv,
) {
	const info = installation(root);
	if (!info)
		return existsSync(recordPath(root))
			? "legacy link; run slotform link <checkout> to migrate"
			: "not linked";
	const active = join(linkBackup(root), info.stage);
	const failure = readBytes(join(linkBackup(root), "failure"));
	if (failure)
		return `${info.checkout}; last successful installation ${info.stage}; refresh failed: ${failure.toString().split("\n")[0]}`;
	const status = installed.every((node) => node.root.startsWith(active + sep))
		? "active"
		: "installation changed";
	if (!existsSync(info.checkout))
		return `${info.checkout}; checkout missing; ${info.stage}`;
	const stale = stalePackages(info.checkout, env, info.packages);
	return [
		info.checkout,
		status,
		info.stage,
		...(stale.length ? [`pending: ${stale.join(", ")}`] : []),
	].join("; ");
}
