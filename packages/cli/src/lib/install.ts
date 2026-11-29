import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, matchesGlob, posix, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { z } from "zod";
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

const CLI_DIR = fileURLToPath(new URL("../..", import.meta.url));

export const WORKSPACE_YAML = "pnpm-workspace.yaml";
export const LOCKFILE = "pnpm-lock.yaml";

export function linkBackup(root: string): string {
	return join(root, GENERATED_DIR, "link");
}

export function assertUnlinked(cwd: string): void {
	if (existsSync(linkBackup(installRoot(cwd)))) {
		throw new SlotformError(
			"The app is linked to a Slotform checkout; run `slotform unlink` first.",
			"APP_LINKED",
		);
	}
}

export function installSlotform(cwd: string, env: NodeJS.ProcessEnv): void {
	assertUnlinked(cwd);
	const pkgPath = join(cwd, "package.json");
	const pkg = readManifest(pkgPath);
	const workspace = slotformWorkspaceRoot(cwd);
	if (workspace) {
		const next = JSON.stringify(toWorkspaceSpecs(pkg), null, "\t");
		if (next !== JSON.stringify(pkg, null, "\t")) {
			writeFileSync(pkgPath, `${next}\n`);
		}
		pnpmInstall(workspace, [], env);
		return;
	}
	const root = installRoot(cwd);
	const workspacePath = join(root, WORKSPACE_YAML);
	writeFileSync(
		workspacePath,
		pnpmWorkspaceTemplate(
			existsSync(workspacePath) ? readFileSync(workspacePath, "utf8") : null,
			namedSlotformPackages(pkg),
		),
	);
	pnpmInstall(root, [], env);
}

export function namedSlotformPackages(pkg: Manifest): SlotformPackage[] {
	return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter(
		isSlotformPackage,
	);
}

export function pnpmInstall(
	cwd: string,
	args: readonly string[],
	env: NodeJS.ProcessEnv,
): void {
	runPnpm(cwd, ["install", ...args], env, "inherit");
}

const projectsSchema = z.array(z.looseObject({ path: z.string() }));

export function workspaceProjects(
	root: string,
	env: NodeJS.ProcessEnv,
): string[] {
	const listing = runPnpm(
		root,
		["ls", "--recursive", "--depth", "-1", "--json"],
		env,
		"pipe",
	);
	return projectsSchema.parse(JSON.parse(listing)).map(({ path }) => path);
}

function runPnpm(
	cwd: string,
	args: readonly string[],
	env: NodeJS.ProcessEnv,
	stdout: "inherit" | "pipe",
): string {
	const result = spawnSync("pnpm", args, {
		cwd,
		stdio: ["inherit", stdout, "inherit"],
		env,
		encoding: "utf8",
	});
	if (isErrno(result.error, "ENOENT")) {
		throw new SlotformError(
			"pnpm is not installed; install it with `corepack enable` or `npm i -g pnpm`.",
			"INSTALL_FAILED",
		);
	}
	if (result.status !== 0) {
		throw new SlotformError(
			`pnpm ${args[0]} failed (exit ${result.status ?? "signal"}).`,
			"INSTALL_FAILED",
		);
	}
	return result.stdout ?? "";
}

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

export const toPosix = (path: string): string => path.split(sep).join("/");

export function installRoot(cwd: string): string {
	return workspaceOf(cwd)?.root ?? realpathSync(cwd);
}

function workspaceOf(
	dir: string,
): { root: string; isProject: (path: string) => boolean } | null {
	const target = realpathSync(dir);
	let root = target;
	while (!existsSync(join(root, WORKSPACE_YAML))) {
		const parent = dirname(root);
		if (parent === root) return null;
		root = parent;
	}
	const manifest: unknown = parse(
		readFileSync(join(root, WORKSPACE_YAML), "utf8"),
	);
	const packages =
		isRecord(manifest) && Array.isArray(manifest.packages)
			? manifest.packages.filter((p): p is string => typeof p === "string")
			: [];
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
	return isProject(target) ? { root, isProject } : null;
}

export function slotformWorkspaceRoot(dir: string): string | null {
	const workspace = workspaceOf(dir);
	return workspace?.isProject(realpathSync(CLI_DIR)) ? workspace.root : null;
}
