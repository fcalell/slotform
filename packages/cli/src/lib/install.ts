import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { pnpmWorkspaceTemplate } from "../templates/pnpm-workspace.ts";
import { ChildLaunchError, runChild } from "./child.ts";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { type Manifest, readManifest } from "./manifest.ts";
import { readBytes } from "./replace-file.ts";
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

export function assertUnlinked(cwd: string, env: NodeJS.ProcessEnv): void {
	if (existsSync(linkBackup(installRoot(cwd, env)))) {
		throw new SlotformError(
			"The app is linked to a Slotform checkout; run `slotform unlink` first.",
			"APP_LINKED",
		);
	}
}

export function installSlotform(
	cwd: string,
	env: NodeJS.ProcessEnv,
	write: (path: string, content: string, before: string | null) => void,
): void {
	assertUnlinked(cwd, env);
	const workspace = slotformWorkspaceRoot(cwd, env);
	if (workspace) {
		const path = join(cwd, "package.json");
		const before = readFileSync(path, "utf8");
		const pkg = readManifest(path);
		const next = JSON.stringify(toWorkspaceSpecs(pkg), null, "\t");
		if (next !== JSON.stringify(pkg, null, "\t")) {
			write(path, `${next}\n`, before);
		}
		pnpmInstall(workspace, [], env);
		return;
	}
	const root = installRoot(cwd, env);
	const path = join(root, WORKSPACE_YAML);
	const before = readBytes(path)?.toString() ?? null;
	write(path, pnpmWorkspaceTemplate(before), before);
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
	try {
		const run = runChild("pnpm", args, {
			cwd,
			stdio: ["inherit", stdout, "inherit"],
			env,
		});
		if (run.ok) return run.stdout;
		throw new SlotformError(
			`pnpm ${args[0]} failed (${run.ending}).`,
			"INSTALL_FAILED",
		);
	} catch (error) {
		if (!(error instanceof ChildLaunchError)) throw error;
		if (!isErrno(error.cause, "ENOENT")) throw error;
		throw new ChildLaunchError(
			`${error.message} Install pnpm with \`corepack enable\` or \`npm i -g pnpm\`.`,
			error.cause,
		);
	}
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

const listings = new Map<string, readonly string[]>();

function listedProjects(
	root: string,
	env: NodeJS.ProcessEnv,
): readonly string[] {
	const cached = listings.get(root);
	if (cached) return cached;
	const projects = workspaceProjects(root, env).map((path) =>
		realpathSync(path),
	);
	listings.set(root, projects);
	return projects;
}

function workspaceOf(dir: string, env: NodeJS.ProcessEnv): string | null {
	const target = realpathSync(dir);
	let root = target;
	while (!existsSync(join(root, WORKSPACE_YAML))) {
		const parent = dirname(root);
		if (parent === root) return null;
		root = parent;
	}
	return listedProjects(root, env).includes(target) ? root : null;
}

export function installRoot(cwd: string, env: NodeJS.ProcessEnv): string {
	return workspaceOf(cwd, env) ?? realpathSync(cwd);
}

export function slotformWorkspaceRoot(
	dir: string,
	env: NodeJS.ProcessEnv,
): string | null {
	const root = workspaceOf(dir, env);
	return root !== null &&
		listedProjects(root, env).includes(realpathSync(CLI_DIR))
		? root
		: null;
}

export function writeMemberManifest(
	dir: string,
	env: NodeJS.ProcessEnv,
	render: (workspace: boolean) => string,
	write: (path: string, content: string) => void,
): boolean {
	const path = join(dir, "package.json");
	write(path, render(false));
	listings.clear();
	const workspace = slotformWorkspaceRoot(dir, env) !== null;
	if (workspace) write(path, render(true));
	return workspace;
}
