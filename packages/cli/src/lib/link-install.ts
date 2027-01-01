import {
	cpSync,
	existsSync,
	lstatSync,
	mkdirSync,
	readdirSync,
	readlinkSync,
	realpathSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { parseDocument } from "yaml";
import { z } from "zod";
import type { Change } from "./change.ts";
import { sha256 } from "./digest.ts";
import { ProjectError, SlotformError } from "./errors.ts";
import {
	LOCKFILE,
	linkBackup,
	namedSlotformPackages,
	pnpmInstall,
	recordPath,
	toPosix,
	WORKSPACE_YAML,
	withSlotformSpecs,
	workspaceProjects,
} from "./install.ts";
import { isRecord } from "./is-record.ts";
import { snapshot } from "./link-build.ts";
import { readManifest } from "./manifest.ts";
import { resolvePackages } from "./package-graph.ts";
import { readBytes } from "./replace-file.ts";
import { isSlotformPackage } from "./slotform-packages.ts";

const member = z
	.string()
	.refine(
		(value) => !value.startsWith("/") && !value.split(sep).includes(".."),
	);
const record = z.object({
	checkout: z.string(),
	stage: z.string().regex(/^install-[a-zA-Z0-9]+$/),
	projects: z.array(member),
	entries: z.array(
		member.refine((path) =>
			/(?:^|\/)node_modules\/(?:@[^/]+\/)?[^/]+$/.test(path),
		),
	),
	graph: z.string(),
	packages: z.record(
		z.string().refine(isSlotformPackage),
		z.string().regex(/^[0-9a-f]{64}$/),
	),
});
export type Installation = z.infer<typeof record>;

export function installation(root: string) {
	const bytes = readBytes(recordPath(root));
	if (!bytes) return null;
	const data: unknown = JSON.parse(bytes.toString());
	if (isRecord(data) && "files" in data) return null;
	return record.parse(data);
}

export function consumers(root: string, env: NodeJS.ProcessEnv) {
	const projects = [...new Set([root, ...workspaceProjects(root, env)])].map(
		(dir) => relative(root, dir),
	);
	const names = [
		...new Set(
			projects.flatMap((project) => {
				const path = join(root, project, "package.json");
				return existsSync(path)
					? namedSlotformPackages(readManifest(path))
					: [];
			}),
		),
	];
	if (!names.length)
		throw new SlotformError(
			"The workspace has no Slotform dependencies.",
			"LINK_FAILED",
		);
	return { projects, names };
}

export function graphOf(
	root: string,
	projects: string[],
	checkout: string,
	packages: Installation["packages"],
) {
	const files = [
		LOCKFILE,
		WORKSPACE_YAML,
		".pnpmfile.mjs",
		".npmrc",
		...projects.map((project) => join(project, "package.json")),
	];
	return sha256(
		JSON.stringify([
			checkout,
			files.map((file) => [file, readBytes(join(root, file))?.toString()]),
			Object.entries(packages)
				.sort()
				.map(([name, id]) => [
					name,
					readManifest(join(snapshot(checkout, id), "package.json")),
				]),
		]),
	);
}

function validate(stage: string, projects: string[]) {
	const installed = new Map<string, string>();
	for (const project of projects) {
		const dir = join(stage, project);
		const path = join(dir, "package.json");
		if (!existsSync(path)) continue;
		const { nodes, problems } = resolvePackages(
			dir,
			namedSlotformPackages(readManifest(path)),
		);
		if (problems.length) throw new ProjectError(problems);
		for (const node of nodes) {
			if (!node.root.startsWith(stage + sep))
				throw new Error(
					`${node.name} resolves outside the isolated installation: ${node.root}`,
				);
			if (installed.has(node.name) && installed.get(node.name) !== node.root)
				throw new Error(
					`Multiple peer variants of ${node.name} in this workspace`,
				);
			installed.set(node.name, node.root);
		}
	}
	return installed;
}

function prepare(
	root: string,
	stage: string,
	info: Installation,
	env: NodeJS.ProcessEnv,
) {
	const { projects, checkout, packages } = info;
	const doc = parseDocument(
		readBytes(join(root, WORKSPACE_YAML))?.toString() ?? "",
	);
	const spec = (dir: string, name: string) => {
		if (!isSlotformPackage(name) || !packages[name])
			throw new Error(`Missing artifact: ${name}`);
		return `file:${toPosix(relative(dir, snapshot(checkout, packages[name])))}`;
	};
	for (const name of Object.keys(packages))
		doc.setIn(["overrides", name], spec(stage, name));
	writeFileSync(join(stage, WORKSPACE_YAML), String(doc));
	for (const file of [LOCKFILE, ".pnpmfile.mjs", ".npmrc"]) {
		if (existsSync(join(root, file)))
			cpSync(join(root, file), join(stage, file));
	}
	const local = new Map<string, string>();
	for (const project of projects) {
		const path = join(root, project, "package.json");
		if (!existsSync(path)) continue;
		const dir = join(stage, project);
		mkdirSync(dir, { recursive: true });
		const pkg = readManifest(path);
		if (pkg.name) local.set(pkg.name, project);
		const direct = namedSlotformPackages(pkg);
		const manifest = withSlotformSpecs(pkg, (name) => spec(dir, name));
		if (direct.length)
			manifest.dependenciesMeta = {
				...(isRecord(pkg.dependenciesMeta) ? pkg.dependenciesMeta : {}),
				...Object.fromEntries(direct.map((name) => [name, { injected: true }])),
			};
		writeFileSync(join(dir, "package.json"), JSON.stringify(manifest));
	}
	pnpmInstall(stage, ["--no-frozen-lockfile"], env);
	validate(stage, projects);
	for (const project of projects) {
		for (const [name, target] of local) {
			if (
				!/^(?:@[\w.-]+\/)?[\w.-]+$/.test(name) ||
				name.split("/").some((part) => part === "." || part === "..")
			)
				throw new Error(`Invalid package name: ${name}`);
			const path = join(stage, project, "node_modules", name);
			if (
				!lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() ||
				realpathSync(path) !== join(stage, target)
			)
				continue;
			rmSync(path);
			symlinkSync(join(root, target), path, "dir");
		}
	}
}

function entriesOf(stage: string, projects: string[]) {
	return projects.flatMap((project) => {
		const modules = join(project, "node_modules");
		const dir = join(stage, modules);
		if (!existsSync(dir)) return [];
		return readdirSync(dir).flatMap((name) => {
			if (name.startsWith(".") && name !== ".bin") return [];
			if (name.startsWith("@"))
				return readdirSync(join(dir, name)).map((pkg) =>
					join(modules, name, pkg),
				);
			return [join(modules, name)];
		});
	});
}

function activate(root: string, info: Installation, change: Change) {
	const base = linkBackup(root);
	const stage = join(base, info.stage);
	info.entries = entriesOf(stage, info.projects);
	for (const rel of info.entries) {
		const path = join(root, rel);
		const backup = join(base, "original", rel);
		const actual = realpathSync(join(stage, rel));
		const target = actual.startsWith(stage + sep)
			? join(base, "current", relative(stage, actual))
			: actual;
		mkdirSync(dirname(path), { recursive: true });
		if (realpathSync(dirname(path)) !== dirname(path))
			throw new Error(
				`Refusing a redirected modules directory: ${dirname(path)}`,
			);
		if (lstatSync(path, { throwIfNoEntry: false })) {
			mkdirSync(dirname(backup), { recursive: true });
			change.move(path, backup);
		}
		const staged = join(change.stage(), "link");
		symlinkSync(relative(dirname(path), target), staged, "dir");
		change.move(staged, path);
	}
	const current = join(base, "current");
	if (lstatSync(current, { throwIfNoEntry: false }))
		change.move(current, join(change.stage(), "previous"));
	const next = join(change.stage(), "next");
	symlinkSync(info.stage, next, "dir");
	change.move(next, current);
}

export function deactivate(root: string, info: Installation, change: Change) {
	const base = linkBackup(root);
	for (const rel of info.entries) {
		const path = join(root, rel);
		const backup = join(base, "original", rel);
		const target = readlinkSync(path);
		if (
			realpathSync(resolve(dirname(path), target)) !==
			realpathSync(join(base, info.stage, rel))
		)
			throw new Error(`Unexpected installation at ${path}`);
		change.move(path, join(change.stage(), "link"));
		if (lstatSync(backup, { throwIfNoEntry: false })) {
			change.move(backup, path);
		}
	}
}

export function install(
	root: string,
	checkout: string,
	projects: string[],
	packages: Installation["packages"],
	env: NodeJS.ProcessEnv,
	change: Change,
) {
	const base = linkBackup(root);
	const graph = graphOf(root, projects, checkout, packages);
	const old = installation(root);
	if (
		old?.graph === graph &&
		isDeepStrictEqual(old.entries, entriesOf(join(base, old.stage), projects))
	) {
		const stage = join(base, old.stage);
		const installed = validate(stage, projects);
		const swaps: { path: string; candidate: string; previous: string }[] = [];
		for (const [name, path] of installed) {
			if (!isSlotformPackage(name) || old.packages[name] === packages[name])
				continue;
			const id = packages[name];
			if (!id) throw new Error(`Missing artifact for ${name}`);
			const folder = change.stage();
			const candidate = join(folder, "next");
			const previous = join(folder, "previous");
			cpSync(snapshot(checkout, id), candidate, { recursive: true });
			const nested = join(path, "node_modules");
			if (existsSync(nested))
				cpSync(nested, join(candidate, "node_modules"), {
					recursive: true,
					verbatimSymlinks: true,
				});
			swaps.push({ path, candidate, previous });
		}
		for (const { path, previous, candidate } of swaps) {
			change.move(path, previous);
			change.move(candidate, path);
		}
		validate(stage, projects);
		return { ...old, packages };
	}
	if (old?.projects.some((project) => !projects.includes(project)))
		throw new Error(
			"Workspace members were removed. Unlink before changing workspace membership.",
		);
	mkdirSync(base, { recursive: true });
	const fresh = change.stage("install");
	const stage = join(base, basename(fresh));
	change.move(fresh, stage);
	const info = record.parse({
		checkout,
		projects,
		entries: [],
		graph,
		packages,
		stage: relative(base, stage),
	});
	prepare(root, stage, info, env);
	if (old) deactivate(root, old, change);
	activate(root, info, change);
	if (old) change.move(join(base, old.stage), join(change.stage(), "old"));
	return info;
}
