import {
	existsSync,
	mkdtempSync,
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
import { cliManifest, type Manifest, readManifest } from "./manifest.ts";
import { installedRoot } from "./package-info.ts";
import { appClosureManifests, requiredPeers } from "./plugin-dependencies.ts";
import type { Project } from "./project.ts";
import { readBytes } from "./replace-file.ts";
import { isSlotformPackage, pluginSpecs } from "./slotform-packages.ts";

const PNPM_FILES = [".npmrc", ".pnpmfile.cjs", ".pnpmfile.mjs"];
const LOCAL_SPEC = /^(file|link):(.*)$/;

const declaredBy = (manifest: Manifest): Record<string, string> => ({
	...manifest.devDependencies,
	...manifest.dependencies,
});

type PackageHost = Pick<Project, "root" | "env" | "packages">;

function heldPackages(
	{ root, env, packages }: PackageHost,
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

export function stagePackages(project: PackageHost) {
	const { root, env } = project;
	const dir = realpathSync(mkdtempSync(join(tmpdir(), "slotform-plugins-")));
	const top = installRoot(root, env);
	const declared = declaredBy(readManifest(join(root, "package.json")));
	const held = heldPackages(project, Object.keys(declared));
	const links = Object.fromEntries(
		[...held].map(([name, path]) => [name, `link:${path}`]),
	);
	const manifestPath = join(top, "package.json");
	const packageManager = existsSync(manifestPath)
		? readManifest(manifestPath).packageManager
		: undefined;
	for (const file of PNPM_FILES)
		if (existsSync(join(top, file)))
			symlinkSync(join(top, file), join(dir, file));
	writeFileSync(join(dir, WORKSPACE_YAML), workspaceSettings(top, links));

	const manifest = join(dir, "package.json");
	const install = (dependencies: Record<string, string>) => {
		writeFileSync(
			manifest,
			`${JSON.stringify({ private: true, packageManager, dependencies })}\n`,
		);
		pnpmInstall(dir, ["--ignore-scripts", "--loglevel=error"], env);
	};
	const dependencies = Object.fromEntries(
		Object.entries(links).filter(([name]) => Object.hasOwn(declared, name)),
	);
	return {
		dir,
		install(packages: readonly string[]) {
			for (const [name, spec] of Object.entries(
				pluginSpecs(packages, cliManifest.version),
			)) {
				dependencies[name] = links[name] ?? declared[name] ?? spec;
			}
			install(dependencies);
			const peers = requiredPeers(appClosureManifests(dir, packages), declared);
			if (
				Object.entries(peers).some(
					([name, range]) => dependencies[name] !== range,
				)
			) {
				Object.assign(dependencies, peers);
				install(dependencies);
			}
		},
		remove() {
			rmSync(dir, { recursive: true, force: true });
		},
	};
}
