import {
	existsSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { isMap, isScalar, parseDocument } from "yaml";
import { pnpmWorkspaceTemplate } from "../templates/pnpm-workspace.ts";
import {
	installRoot,
	pnpmInstall,
	slotformWorkspaceRoot,
	WORKSPACE_YAML,
	workspaceProjects,
} from "./install.ts";
import { type Manifest, readManifest } from "./manifest.ts";
import { installedRoot } from "./package-info.ts";
import type { PackageSource } from "./plugin-setup.ts";
import type { Project } from "./project.ts";
import { readBytes } from "./replace-file.ts";
import { isSlotformPackage, slotformSpec } from "./slotform-packages.ts";

const PNPM_FILES = [".npmrc", ".pnpmfile.cjs", ".pnpmfile.mjs"];
const LOCAL_SPEC = /^(file|link):(.*)$/;

const declaredBy = (manifest: Manifest): Record<string, string> => ({
	...manifest.devDependencies,
	...manifest.dependencies,
});

function heldPackages(
	{ root, env, packages }: Project,
	declared: readonly string[],
): Map<string, string> {
	const held = new Map(packages.map((node) => [node.name, node.root]));
	for (const name of declared) {
		const found = installedRoot(name, root);
		if (found !== null) held.set(name, found);
	}
	const workspace = slotformWorkspaceRoot(root, env);
	for (const project of workspace ? workspaceProjects(workspace, env) : []) {
		const { name } = readManifest(join(project, "package.json"));
		if (name !== undefined && isSlotformPackage(name))
			held.set(name, realpathSync(project));
	}
	return held;
}

function workspaceSettings(
	root: string,
	links: Readonly<Record<string, string>>,
): string {
	const existing = readBytes(join(root, WORKSPACE_YAML))?.toString() ?? null;
	const doc = parseDocument(pnpmWorkspaceTemplate(existing));
	doc.delete("packages");
	doc.delete("patchedDependencies");
	const overrides = doc.get("overrides", true);
	for (const { value } of isMap(overrides) ? overrides.items : []) {
		if (!isScalar(value) || typeof value.value !== "string") continue;
		const [, kind, path] = LOCAL_SPEC.exec(value.value) ?? [];
		if (path !== undefined) value.value = `${kind}:${resolve(root, path)}`;
	}
	for (const [name, link] of Object.entries(links))
		doc.setIn(["overrides", name], link);
	return String(doc);
}

export function stagePackages(
	project: Project,
): PackageSource & { remove(): void } {
	const { root, env } = project;
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "slotform-add-")));
	const top = installRoot(root, env);
	const declared = declaredBy(readManifest(join(root, "package.json")));
	const held = heldPackages(project, Object.keys(declared));
	const links = Object.fromEntries(
		[...held].map(([name, path]) => [name, `link:${path}`]),
	);
	const { packageManager } = readManifest(join(top, "package.json"));
	for (const file of PNPM_FILES)
		if (existsSync(join(top, file)))
			symlinkSync(join(top, file), join(dir, file));
	writeFileSync(join(dir, WORKSPACE_YAML), workspaceSettings(top, links));

	const specOf = (name: string): string =>
		links[name] ??
		declared[name] ??
		(isSlotformPackage(name) ? slotformSpec() : "latest");
	return {
		dir,
		install(packages) {
			const manifest = join(dir, "package.json");
			const names = Object.keys(declared).filter((name) => held.has(name));
			const next = `${JSON.stringify({
				private: true,
				packageManager,
				dependencies: Object.fromEntries(
					[...names, ...packages].map((name) => [name, specOf(name)]),
				),
			})}\n`;
			if (existsSync(manifest) && readFileSync(manifest, "utf8") === next)
				return;
			writeFileSync(manifest, next);
			pnpmInstall(dir, ["--ignore-scripts", "--loglevel=error"], env);
		},
		remove() {
			rmSync(dir, { recursive: true, force: true });
		},
	};
}
