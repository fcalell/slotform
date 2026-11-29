import {
	cpSync,
	existsSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join, posix, relative } from "node:path";
import { log } from "@clack/prompts";
import { parseDocument } from "yaml";
import { SlotformError } from "../lib/errors.ts";
import { GENERATED_DIR, VITE_CACHE_DIR } from "../lib/generated-dir.ts";
import {
	installRoot,
	LOCKFILE,
	linkBackup,
	namedSlotformPackages,
	pnpmInstall,
	slotformWorkspaceRoot,
	toPosix,
	WORKSPACE_YAML,
	withSlotformSpecs,
	workspaceProjects,
} from "../lib/install.ts";
import { isRecord } from "../lib/is-record.ts";
import { type Manifest, readManifest } from "../lib/manifest.ts";
import {
	SLOTFORM_PACKAGES,
	type SlotformPackage,
	slotformClosure,
} from "../lib/slotform-packages.ts";

const ROOT_FILES = [WORKSPACE_YAML, LOCKFILE];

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

function projectsOf(root: string, env: NodeJS.ProcessEnv): string[] {
	const projects = workspaceProjects(root, env);
	for (const dir of projects) {
		if (dir !== root && existsSync(linkBackup(dir))) {
			throw new SlotformError(
				`${linkBackup(dir)} holds install files an earlier \`slotform link\` kept, which this one does not restore: copy its package.json back to ${dir} and its ${WORKSPACE_YAML} and ${LOCKFILE} to ${root}, then delete it.`,
				"LINK_FAILED",
			);
		}
	}
	return projects;
}

export function linkedInstall(
	pkg: Manifest,
	checkout: { fromApp: string; fromRoot: string },
): { manifest: Manifest; overrides: Partial<Record<SlotformPackage, string>> } {
	const direct = namedSlotformPackages(pkg);
	const spec = (from: string, name: SlotformPackage) =>
		`file:${posix.join(from, SLOTFORM_PACKAGES[name].dir)}`;
	const meta = isRecord(pkg.dependenciesMeta) ? pkg.dependenciesMeta : {};
	return {
		manifest: {
			...withSlotformSpecs(pkg, (name) => spec(checkout.fromApp, name)),
			dependenciesMeta: {
				...meta,
				...Object.fromEntries(direct.map((name) => [name, { injected: true }])),
			},
		},
		overrides: Object.fromEntries(
			slotformClosure(direct).map((name) => [
				name,
				spec(checkout.fromRoot, name),
			]),
		),
	};
}

function assertBuilt(
	checkout: string,
	names: readonly SlotformPackage[],
): void {
	const unbuilt: SlotformPackage[] = [];
	for (const name of names) {
		const dir = join(checkout, SLOTFORM_PACKAGES[name].dir);
		if (!existsSync(join(dir, "package.json"))) {
			throw new SlotformError(
				`${checkout} is no Slotform checkout: it has no ${SLOTFORM_PACKAGES[name].dir}/package.json.`,
				"LINK_FAILED",
			);
		}
		const { files } = readManifest(join(dir, "package.json"));
		if (
			Array.isArray(files) &&
			files.includes("dist") &&
			!existsSync(join(dir, "dist"))
		) {
			unbuilt.push(name);
		}
	}
	if (unbuilt.length > 0) {
		throw new SlotformError(
			`The checkout is not built (no dist/ in ${unbuilt.join(", ")}); run \`pnpm turbo run build\` in ${checkout}.`,
			"LINK_FAILED",
		);
	}
}

export function link(
	cwd: string,
	checkout: string,
	env: NodeJS.ProcessEnv,
): void {
	if (slotformWorkspaceRoot(cwd) !== null) {
		throw new SlotformError(
			"An app inside the Slotform workspace takes each Slotform package as `workspace:*`; it links nothing.",
			"LINK_FAILED",
		);
	}
	const root = installRoot(cwd);
	const apps = projectsOf(root, env)
		.map((dir) => {
			const manifestPath = join(dir, "package.json");
			return { dir, manifestPath, pkg: readManifest(manifestPath) };
		})
		.filter(({ pkg }) => namedSlotformPackages(pkg).length > 0);
	if (apps.length === 0) {
		throw new SlotformError(
			"No app of the install root names a Slotform package.",
			"LINK_FAILED",
		);
	}
	assertBuilt(
		checkout,
		slotformClosure(apps.flatMap(({ pkg }) => namedSlotformPackages(pkg))),
	);

	const backup = linkBackup(root);
	const kept = [
		...(existsSync(backup) ? [] : ROOT_FILES),
		...apps.map(({ manifestPath }) => relative(root, manifestPath)),
	];
	for (const rel of kept) {
		const path = join(root, rel);
		const copy = join(backup, rel);
		if (existsSync(path) && !existsSync(copy)) cpSync(path, copy);
	}

	const fromRoot = toPosix(relative(root, checkout));
	const overrides: Partial<Record<SlotformPackage, string>> = {};
	for (const { dir, manifestPath, pkg } of apps) {
		const linked = linkedInstall(pkg, {
			fromApp: toPosix(relative(dir, checkout)),
			fromRoot,
		});
		writeFileSync(
			manifestPath,
			`${JSON.stringify(linked.manifest, null, "\t")}\n`,
		);
		Object.assign(overrides, linked.overrides);
	}
	const yamlPath = join(root, WORKSPACE_YAML);
	const doc = parseDocument(
		existsSync(yamlPath) ? readFileSync(yamlPath, "utf8") : "",
	);
	for (const [name, spec] of Object.entries(overrides)) {
		doc.setIn(["overrides", name], spec);
	}
	writeFileSync(yamlPath, String(doc));
	pnpmInstall(root, [], env);
	clearOptimizerCaches(apps.map(({ dir }) => dir));
	log.success(
		`Linked ${apps.map(({ dir }) => relative(root, dir) || ".").join(", ")} to ${checkout}.`,
	);
}

export function unlink(cwd: string, env: NodeJS.ProcessEnv): void {
	const root = installRoot(cwd);
	const projects = projectsOf(root, env);
	const backup = linkBackup(root);
	if (!existsSync(backup)) {
		throw new SlotformError("The app is not linked.", "NOT_LINKED");
	}
	for (const rel of ROOT_FILES) {
		if (!existsSync(join(backup, rel)))
			rmSync(join(root, rel), { force: true });
	}
	cpSync(backup, root, { recursive: true });
	rmSync(backup, { recursive: true });
	pnpmInstall(root, ["--frozen-lockfile"], env);
	clearOptimizerCaches(projects);
	log.success(
		"Unlinked; every app of the install root installs from its lockfile.",
	);
}
