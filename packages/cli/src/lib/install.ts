import { spawnSync } from "node:child_process";
import {
	existsSync,
	globSync,
	readFileSync,
	realpathSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, matchesGlob, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { pnpmWorkspaceTemplate } from "../templates/pnpm-workspace.ts";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { leaves } from "./inside-project.ts";
import { isRecord } from "./is-record.ts";
import { type Manifest, readManifest } from "./manifest.ts";
import {
	isSlotformPackage,
	type SlotformPackage,
} from "./slotform-packages.ts";

// This package's root, from `src/lib/` or `dist/lib/`.
const CLI_DIR = fileURLToPath(new URL("../..", import.meta.url));

// The install files as they were before `slotform link`, under the install
// root, each at its path relative to that root. Its presence is what makes
// every app of the root linked.
export const LINK_DIR = join(GENERATED_DIR, "link");

// The link backup of the install root the app at `cwd` installs from.
export function linkBackup(cwd: string): string {
	return join(installRoot(cwd), LINK_DIR);
}

// Fails when the app is linked: the backup under `LINK_DIR` is the committed
// state, and `slotform unlink` restores it over any later install or build.
export function assertUnlinked(cwd: string): void {
	if (existsSync(linkBackup(cwd))) {
		throw new SlotformError(
			"The app is linked to a Slotform checkout; run `slotform unlink` first.",
			"APP_LINKED",
		);
	}
}

// Brings the app's Slotform packages in line with its `package.json`, then installs: docs/architecture/consumer-project.md, "Installing Slotform".
export function installSlotform(cwd: string, env: NodeJS.ProcessEnv): void {
	assertUnlinked(cwd);
	const pkgPath = join(cwd, "package.json");
	const pkg = readManifest(pkgPath);
	const workspace = slotformWorkspaceRoot(cwd);
	// Inside the Slotform workspace its root carries the build verdicts by hand.
	if (workspace) {
		const next = JSON.stringify(toWorkspaceSpecs(pkg), null, "\t");
		if (next !== JSON.stringify(pkg, null, "\t")) {
			writeFileSync(pkgPath, `${next}\n`);
		}
		pnpmInstall(workspace, [], env);
		return;
	}
	const root = installRoot(cwd);
	const workspacePath = join(root, "pnpm-workspace.yaml");
	writeFileSync(
		workspacePath,
		pnpmWorkspaceTemplate(
			existsSync(workspacePath) ? readFileSync(workspacePath, "utf8") : null,
			namedSlotformPackages(pkg),
		),
	);
	pnpmInstall(root, [], env);
}

// The Slotform packages the app's `dependencies` and `devDependencies` name.
export function namedSlotformPackages(pkg: Manifest): SlotformPackage[] {
	return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter(
		isSlotformPackage,
	);
}

// Runs `pnpm install` with `args` in `cwd`.
export function pnpmInstall(
	cwd: string,
	args: readonly string[],
	env: NodeJS.ProcessEnv,
): void {
	const result = spawnSync("pnpm", ["install", ...args], {
		cwd,
		stdio: "inherit",
		env,
	});
	if (isErrno(result.error, "ENOENT")) {
		throw new SlotformError(
			"pnpm is not installed; install it with `corepack enable` or `npm i -g pnpm`.",
			"INSTALL_FAILED",
		);
	}
	if (result.status !== 0) {
		throw new SlotformError(
			`pnpm install failed (exit ${result.status ?? "signal"}).`,
			"INSTALL_FAILED",
		);
	}
}

// The manifest with each Slotform package in `dependencies` and
// `devDependencies` given `spec(name)`.
export function withSlotformSpecs(
	pkg: Manifest,
	spec: (name: SlotformPackage) => string,
): Manifest {
	const rewrite = (deps?: Record<string, string>) =>
		deps &&
		Object.fromEntries(
			Object.entries(deps).map(([name, current]) => [
				name,
				isSlotformPackage(name) ? spec(name) : current,
			]),
		);
	return {
		...pkg,
		dependencies: rewrite(pkg.dependencies),
		devDependencies: rewrite(pkg.devDependencies),
	};
}

export function toWorkspaceSpecs(pkg: Manifest): Manifest {
	return withSlotformSpecs(pkg, () => "workspace:*");
}

// `path` with POSIX separators, as specs and workspace globs take it.
export const toPosix = (path: string): string => path.split(sep).join("/");

// The directory that holds the app's `pnpm-workspace.yaml` and
// `pnpm-lock.yaml`, where its install runs: the root of the pnpm workspace
// the app is a project of (a consumer monorepo), else the app.
export function installRoot(cwd: string): string {
	return workspaceOf(cwd)?.root ?? cwd;
}

// The root of the pnpm workspace `dir` is a project of, with the test of
// whether a path is one of its projects. pnpm takes the nearest
// `pnpm-workspace.yaml` above a directory as its workspace; null when none is
// above `dir` or `dir` is not a project of it.
function workspaceOf(
	dir: string,
): { root: string; isProject: (path: string) => boolean } | null {
	const target = realpathSync(dir);
	let root = target;
	while (!existsSync(join(root, "pnpm-workspace.yaml"))) {
		const parent = dirname(root);
		if (parent === root) return null;
		root = parent;
	}
	const { isProject } = workspaceAt(root);
	return isProject(target) ? { root, isProject } : null;
}

// The `packages` globs of the `pnpm-workspace.yaml` at `root` that take a
// project in, with the test of whether a path is a project of that workspace.
function workspaceAt(root: string): {
	includes: string[];
	isProject: (path: string) => boolean;
} {
	const yamlPath = join(root, "pnpm-workspace.yaml");
	const manifest: unknown = existsSync(yamlPath)
		? parse(readFileSync(yamlPath, "utf8"))
		: null;
	const packages =
		isRecord(manifest) && Array.isArray(manifest.packages)
			? manifest.packages.filter((p): p is string => typeof p === "string")
			: [];
	// pnpm accepts `./apps/*`, `..` segments and repeated slashes.
	const globs = packages.map((p) => ({
		exclude: p.startsWith("!"),
		glob: posix.normalize(p.replace(/^!/, "")),
	}));
	const isProject = (path: string): boolean => {
		const rel = relative(root, path);
		if (leaves(rel)) return false;
		const project = toPosix(rel);
		const matches = (exclude: boolean) =>
			globs.some((g) => g.exclude === exclude && matchesGlob(project, g.glob));
		return matches(false) && !matches(true);
	};
	return {
		includes: globs.filter((g) => !g.exclude).map((g) => g.glob),
		isProject,
	};
}

// The Slotform apps installed at `root` (an `installRoot`): the root and each
// project of its workspace whose `package.json` names a Slotform package.
export function slotformApps(root: string): string[] {
	const { includes, isProject } = workspaceAt(root);
	// pnpm never takes a project from under `node_modules`.
	const projects = globSync(includes, {
		cwd: root,
		exclude: ["**/node_modules"],
	})
		.map((path) => join(root, path))
		.filter(isProject);
	// pnpm counts the root a project whatever the globs say.
	return [...new Set([root, ...projects])].filter((dir) => {
		const pkgPath = join(dir, "package.json");
		return (
			existsSync(pkgPath) &&
			namedSlotformPackages(readManifest(pkgPath)).length > 0
		);
	});
}

// The root of the pnpm workspace `dir` belongs to, when this CLI's package
// (`CLI_DIR`) is a project of that workspace too: the Slotform checkout.
export function slotformWorkspaceRoot(dir: string): string | null {
	const workspace = workspaceOf(dir);
	return workspace?.isProject(realpathSync(CLI_DIR)) ? workspace.root : null;
}
