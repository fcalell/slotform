import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { log } from "@clack/prompts";
import { valid } from "semver";
import { isSeq, parse, parseDocument } from "yaml";
import { z } from "zod";
import { pnpmWorkspaceTemplate } from "../templates/pnpm-workspace.ts";
import type { Change } from "./change.ts";
import { ChildLaunchError, runChild } from "./child.ts";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { cliManifest, type Manifest, readManifest } from "./manifest.ts";
import { resolvePackages } from "./package-graph.ts";
import { approveShown } from "./prompt.ts";
import { readBytes } from "./replace-file.ts";
import {
	isSlotformPackage,
	type SlotformPackage,
	slotformSpec,
} from "./slotform-packages.ts";

const CLI_DIR = fileURLToPath(new URL("../..", import.meta.url));

export const WORKSPACE_YAML = "pnpm-workspace.yaml";
export const LOCKFILE = "pnpm-lock.yaml";

export function linkBackup(root: string): string {
	return join(root, GENERATED_DIR, "link");
}

export const recordPath = (root: string) =>
	join(linkBackup(root), "record.json");

export function assertUnlinked(cwd: string, env: NodeJS.ProcessEnv): void {
	if (existsSync(recordPath(installRoot(cwd, env)))) {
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
	const root = installRoot(cwd, env);
	if (slotformWorkspaceRoot(cwd, env) !== null) {
		const path = join(cwd, "package.json");
		const before = readFileSync(path, "utf8");
		const pkg = readManifest(path);
		const next = withSlotformSpecs(pkg, () => "workspace:*");
		if (
			!isDeepStrictEqual(next.dependencies, pkg.dependencies) ||
			!isDeepStrictEqual(next.devDependencies, pkg.devDependencies)
		)
			write(path, `${JSON.stringify(next, null, "\t")}\n`, before);
	} else {
		const path = join(root, WORKSPACE_YAML);
		const before = readBytes(path)?.toString() ?? null;
		const next = pnpmWorkspaceTemplate(before);
		if (next !== before) write(path, next, before);
	}
	pnpmInstall(root, [], env);
	workspaceRelease(root, env);
}

function workspaceRelease(
	root: string,
	env: NodeJS.ProcessEnv,
): string | undefined {
	const releases = new Map<string, string>();
	for (const dir of listedProjects(root, env)) {
		const path = join(dir, "package.json");
		if (!existsSync(path)) continue;
		const pkg = readManifest(path);
		const names = namedSlotformPackages(pkg);
		const { nodes } = resolvePackages(dir, names);
		const record = (name: string, version: string | null | undefined) => {
			if (version && !releases.has(version))
				releases.set(
					version,
					`${relative(root, dir) || "."} installs ${name}@${version}`,
				);
		};
		for (const { name, manifest } of nodes) record(name, manifest.version);
		for (const name of names) {
			if (!nodes.some((node) => node.name === name))
				record(
					name,
					valid(pkg.dependencies?.[name] ?? pkg.devDependencies?.[name]),
				);
		}
	}
	if (releases.size > 1)
		throw new SlotformError(
			`The workspace needs one Slotform release: ${[...releases.values()].join("; ")}. Update the Slotform packages together.`,
			"RELEASE_CONFLICT",
		);
	return releases.keys().next().value;
}

export function dependencySpec(dir: string, env: NodeJS.ProcessEnv): string {
	const root = workspaceRoot(dir);
	const yaml = readBytes(join(root, WORKSPACE_YAML));
	if (yaml === null) return slotformSpec();
	if (slotformWorkspaceRoot(root, env) !== null) return "workspace:*";
	if (
		root === realpathSync(dir) &&
		!parseDocument(yaml.toString()).has("packages") &&
		listedProjects(root, env).length === 1
	)
		return slotformSpec();
	return workspaceRelease(root, env) ?? cliManifest.version;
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

const workspaceSchema = z.object({
	overrides: z.record(z.string(), z.unknown()).nullish(),
});

function hasDirectoryOverride(root: string): boolean {
	const yaml = readBytes(join(root, WORKSPACE_YAML));
	if (yaml === null) return false;
	const { overrides } = workspaceSchema.parse(parse(yaml.toString()) ?? {});
	return Object.values(overrides ?? {}).some((spec) => {
		if (typeof spec !== "string") return false;
		const path = /^(?:file|link):(.+)$/.exec(spec)?.[1];
		return (
			path !== undefined &&
			statSync(resolve(root, path), { throwIfNoEntry: false })?.isDirectory()
		);
	});
}

export function restoreInstall(
	root: string,
	env: NodeJS.ProcessEnv,
	kept: readonly string[] = [],
): void {
	if (
		!existsSync(join(root, "package.json")) &&
		!existsSync(join(root, WORKSPACE_YAML))
	)
		return;
	const path = join(root, LOCKFILE);
	const before = readBytes(path);
	const keepLock = kept.includes(path);
	const reconcile =
		!keepLock &&
		kept.some(
			(file) =>
				file === join(root, WORKSPACE_YAML) ||
				basename(file) === "package.json",
		);
	const bootOnly = before !== null && /(?:^|\n)---\s*$/.test(before.toString());
	if (before === null || bootOnly) {
		pnpmInstall(root, ["--no-lockfile"], withoutManagerPin(env));
	} else {
		const update = reconcile || (!keepLock && hasDirectoryOverride(root));
		pnpmInstall(
			root,
			[update ? "--no-frozen-lockfile" : "--frozen-lockfile"],
			env,
		);
	}
	const after = readBytes(path);
	if (isDeepStrictEqual(before, after)) return;
	if (reconcile && before !== null && after !== null) {
		log.info(`Updated ${LOCKFILE} for the dependency files you kept.`);
		return;
	}
	throw new SlotformError(
		`${LOCKFILE} changed while restoring dependencies. Review it before recovering.`,
		"INSTALL_FAILED",
	);
}

const projectsSchema = z.array(z.looseObject({ path: z.string() }));

function withoutManagerPin(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
	return { ...env, pnpm_config_pm_on_fail: "ignore" };
}

export function workspaceProjects(
	root: string,
	env: NodeJS.ProcessEnv,
): string[] {
	const listing = runPnpm(
		root,
		["ls", "--recursive", "--depth", "-1", "--json"],
		withoutManagerPin(env),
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

export function rewriteSpecs(
	deps: Record<string, string>,
	spec: (name: SlotformPackage) => string,
): Record<string, string> {
	return Object.fromEntries(
		Object.entries(deps).map(([name, current]) => [
			name,
			isSlotformPackage(name) ? spec(name) : current,
		]),
	);
}

export function withSlotformSpecs(
	pkg: Manifest,
	spec: (name: SlotformPackage) => string,
): Manifest {
	return {
		...pkg,
		dependencies: pkg.dependencies && rewriteSpecs(pkg.dependencies, spec),
		devDependencies:
			pkg.devDependencies && rewriteSpecs(pkg.devDependencies, spec),
	};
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

export function workspaceRoot(dir: string): string {
	const target = realpathSync(dir);
	let root = target;
	while (!existsSync(join(root, WORKSPACE_YAML))) {
		const parent = dirname(root);
		if (parent === root) return target;
		root = parent;
	}
	return root;
}

export function installRoot(dir: string, env: NodeJS.ProcessEnv): string {
	const root = workspaceRoot(dir);
	const target = realpathSync(dir);
	if (target !== root && !listedProjects(root, env).includes(target))
		throw new SlotformError(
			`Add ${relative(root, target)} to packages in ${join(root, WORKSPACE_YAML)} before running this command.`,
			"NOT_WORKSPACE_MEMBER",
		);
	return root;
}

export function slotformWorkspaceRoot(
	dir: string,
	env: NodeJS.ProcessEnv,
): string | null {
	const root = installRoot(dir, env);
	return existsSync(join(root, WORKSPACE_YAML)) &&
		listedProjects(root, env).includes(realpathSync(CLI_DIR))
		? root
		: null;
}

export async function registerMember(
	dir: string,
	env: NodeJS.ProcessEnv,
	change: Change,
): Promise<void> {
	const root = workspaceRoot(dir);
	const target = realpathSync(dir);
	if (root === target) return;
	listings.delete(root);
	if (listedProjects(root, env).includes(target)) return;
	const path = join(root, WORKSPACE_YAML);
	const member = toPosix(relative(root, target));
	const before = readFileSync(path, "utf8");
	const doc = parseDocument(before);
	const packages = doc.get("packages", true);
	if (
		(packages !== undefined && !isSeq(packages)) ||
		/[!{}*?[\]()+|\\]/.test(member)
	)
		throw new SlotformError(
			`Register ${member} in ${path} by hand before running this command.`,
			"NOT_WORKSPACE_MEMBER",
		);
	await approveShown(`Add ${member} to packages in ${path}?`, {
		yes: false,
		unattended: `Add ${member} to packages in ${path} before running this command without a terminal.`,
	});
	if (packages === undefined) doc.set("packages", [member]);
	else packages.add(member);
	change.write(path, String(doc), before);
	listings.delete(root);
	installRoot(dir, env);
}
