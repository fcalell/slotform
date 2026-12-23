import { existsSync, readFileSync, rmdirSync, rmSync } from "node:fs";
import { join, posix, relative } from "node:path";
import { log } from "@clack/prompts";
import { parseDocument } from "yaml";
import { z } from "zod";
import { Change } from "../lib/change.ts";
import { sha256 } from "../lib/digest.ts";
import { isErrno } from "../lib/errno.ts";
import { ProjectError, SlotformError } from "../lib/errors.ts";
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
import { type PackageNode, resolvePackages } from "../lib/package-graph.ts";
import { readBytes } from "../lib/replace-file.ts";
import {
	isSlotformPackage,
	type SlotformPackage,
	slotformClosure,
} from "../lib/slotform-packages.ts";
import { SOURCE_DIGEST, sourceDigest } from "../lib/source-digest.ts";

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

interface Member {
	dir: string;
	manifest: Manifest;
}

export function checkoutMembers(
	checkout: string,
	env: NodeJS.ProcessEnv,
): Map<SlotformPackage, Member> {
	const members = new Map<SlotformPackage, Member>();
	for (const dir of workspaceProjects(checkout, env)) {
		const manifest = readManifest(join(dir, "package.json"));
		if (manifest.private === true) continue;
		if (manifest.name === undefined || !isSlotformPackage(manifest.name))
			continue;
		members.set(manifest.name, { dir, manifest });
	}
	if (members.size === 0) {
		throw new SlotformError(
			`${checkout} is no Slotform checkout: its workspace publishes no @slotform/* package.`,
			"LINK_FAILED",
		);
	}
	return members;
}

function memberOf(
	members: ReadonlyMap<SlotformPackage, Member>,
	name: SlotformPackage,
): Member {
	const member = members.get(name);
	if (!member) {
		throw new SlotformError(
			`The checkout's workspace has no ${name}; link a checkout of the release the app installs.`,
			"LINK_FAILED",
		);
	}
	return member;
}

export function linkedInstall(
	pkg: Manifest,
	checkout: {
		root: string;
		fromApp: string;
		fromRoot: string;
		members: ReadonlyMap<SlotformPackage, Member>;
	},
): { manifest: Manifest; overrides: Partial<Record<SlotformPackage, string>> } {
	const direct = namedSlotformPackages(pkg);
	const spec = (from: string, name: SlotformPackage) =>
		`file:${posix.join(from, toPosix(relative(checkout.root, memberOf(checkout.members, name).dir)))}`;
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
			slotformClosure(
				direct,
				(name) => memberOf(checkout.members, name).manifest,
			).map((name) => [name, spec(checkout.fromRoot, name)]),
		),
	};
}

function staleBuild(member: Member): string | null {
	const { files } = member.manifest;
	if (!Array.isArray(files) || !files.includes("dist")) return null;
	if (!existsSync(join(member.dir, "dist"))) return "no dist/";
	if (!existsSync(join(member.dir, "src"))) return null;
	const recorded = join(member.dir, SOURCE_DIGEST);
	if (!existsSync(recorded)) return `no ${SOURCE_DIGEST}`;
	return readFileSync(recorded, "utf8").trim() === sourceDigest(member.dir)
		? null
		: "its sources or manifest changed after its last build";
}

function assertBuilt(
	checkout: string,
	members: ReadonlyMap<SlotformPackage, Member>,
	names: readonly SlotformPackage[],
): void {
	const stale = names.flatMap((name) => {
		const reason = staleBuild(memberOf(members, name));
		return reason === null ? [] : [`${name} (${reason})`];
	});
	if (stale.length > 0) {
		throw new SlotformError(
			`The checkout's build is not current: ${stale.join(", ")}. Run \`pnpm turbo run build\` in ${checkout}.`,
			"LINK_FAILED",
		);
	}
}

export function link(
	cwd: string,
	checkout: string,
	env: NodeJS.ProcessEnv,
): void {
	if (slotformWorkspaceRoot(cwd, env) !== null) {
		throw new SlotformError(
			"An app inside the Slotform workspace takes each Slotform package as `workspace:*`; it links nothing.",
			"LINK_FAILED",
		);
	}
	const root = installRoot(cwd, env);
	const apps = workspaceProjects(root, env)
		.map((dir) => {
			const manifestPath = join(dir, "package.json");
			return {
				dir,
				manifestPath,
				text: readFileSync(manifestPath, "utf8"),
				pkg: readManifest(manifestPath),
			};
		})
		.filter(({ pkg }) => namedSlotformPackages(pkg).length > 0);
	if (apps.length === 0) {
		throw new SlotformError(
			"No app of the install root names a Slotform package.",
			"LINK_FAILED",
		);
	}
	const members = checkoutMembers(checkout, env);
	assertBuilt(
		checkout,
		members,
		slotformClosure(
			apps.flatMap(({ pkg }) => namedSlotformPackages(pkg)),
			(name) => memberOf(members, name).manifest,
		),
	);

	const record = readRecord(root);
	assertUntouched(root, record);
	const yamlPath = join(root, WORKSPACE_YAML);
	const files = [
		yamlPath,
		join(root, LOCKFILE),
		...apps.map(({ manifestPath }) => manifestPath),
	];
	const originals = Object.fromEntries(
		files.map((path) => {
			const rel = relative(root, path);
			const held = record?.files[rel];
			return [
				rel,
				held ? held.original : (readBytes(path)?.toString("base64") ?? null),
			];
		}),
	);

	const change = Change.begin(root, "link");
	try {
		const fromRoot = toPosix(relative(root, checkout));
		const overrides: Partial<Record<SlotformPackage, string>> = {};
		for (const { dir, manifestPath, text, pkg } of apps) {
			const linked = linkedInstall(pkg, {
				root: checkout,
				members,
				fromApp: toPosix(relative(dir, checkout)),
				fromRoot,
			});
			change.write(
				manifestPath,
				`${JSON.stringify(linked.manifest, null, "\t")}\n`,
				text,
			);
			Object.assign(overrides, linked.overrides);
		}
		const yaml = readBytes(yamlPath)?.toString() ?? null;
		const doc = parseDocument(yaml ?? "");
		for (const [name, spec] of Object.entries(overrides)) {
			doc.setIn(["overrides", name], spec);
		}
		change.write(yamlPath, String(doc), yaml);
		change.install(root, [], () => pnpmInstall(root, [], env));
		for (const { dir, pkg } of apps) {
			const { problems } = resolvePackages(dir, namedSlotformPackages(pkg));
			if (problems.length > 0) throw new ProjectError(problems);
		}
		const written: LinkRecord = {
			checkout,
			files: Object.fromEntries(
				Object.entries(originals).map(([rel, original]) => [
					rel,
					{ original, linked: change.installed(join(root, rel)) },
				]),
			),
		};
		change.write(recordPath(root), JSON.stringify(written));
		clearOptimizerCaches(apps.map(({ dir }) => dir));
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
	log.success(
		`Linked ${apps.map(({ dir }) => relative(root, dir) || ".").join(", ")} to ${checkout}.`,
	);
}

export function unlink(cwd: string, env: NodeJS.ProcessEnv): void {
	const root = installRoot(cwd, env);
	const projects = workspaceProjects(root, env);
	const record = readRecord(root);
	if (record === null) {
		throw new SlotformError("The app is not linked.", "NOT_LINKED");
	}
	assertUntouched(root, record);
	const change = Change.begin(root, "unlink");
	try {
		for (const [rel, { original }] of Object.entries(record.files)) {
			const path = join(root, rel);
			if (original === null) change.remove(path);
			else change.write(path, Buffer.from(original, "base64"));
		}
		const locked = existsSync(join(root, LOCKFILE));
		change.install(root, [], () =>
			pnpmInstall(root, locked ? ["--frozen-lockfile"] : [], env),
		);
		change.remove(recordPath(root));
		clearOptimizerCaches(projects);
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
	rmSync(linkBackup(root), { recursive: true, force: true });
	dropEmptyGenerated([...new Set([root, ...projects])]);
	log.success(
		"Unlinked; every app of the install root installs from its lockfile.",
	);
}

export function linkState(
	root: string,
	installed: readonly PackageNode[],
	env: NodeJS.ProcessEnv,
): string {
	const record = readRecord(root);
	if (record === null) return "not linked";
	const { checkout } = record;
	const linked = `linked to ${checkout}; \`slotform unlink\` undoes it`;
	if (!existsSync(checkout)) return `${linked}. The checkout is gone`;
	const members = checkoutMembers(checkout, env);
	const behind = installed.filter(({ name, root: at }) => {
		const member = isSlotformPackage(name) ? members.get(name) : undefined;
		const built = member && builtFrom(member.dir);
		return built !== undefined && built !== builtFrom(at);
	});
	return behind.length === 0
		? linked
		: `${linked}. Built again since: ${behind.map(({ name }) => name).join(", ")}; run \`slotform link\` again`;
}

function builtFrom(dir: string): string | undefined {
	return readBytes(join(dir, SOURCE_DIGEST))?.toString();
}

const recordSchema = z.object({
	checkout: z.string(),
	files: z.record(
		z.string(),
		z.object({
			original: z.string().nullable(),
			linked: z.string().nullable(),
		}),
	),
});

type LinkRecord = z.infer<typeof recordSchema>;

function recordPath(root: string): string {
	return join(linkBackup(root), "record.json");
}

function readRecord(root: string): LinkRecord | null {
	const raw = readBytes(recordPath(root));
	return raw === null ? null : recordSchema.parse(JSON.parse(raw.toString()));
}

function assertUntouched(root: string, record: LinkRecord | null): void {
	const edited = Object.entries(record?.files ?? {})
		.filter(([rel, { linked }]) => {
			const bytes = readBytes(join(root, rel));
			return (bytes === null ? null : sha256(bytes)) !== linked;
		})
		.map(([rel]) => rel);
	if (edited.length > 0) {
		throw new SlotformError(
			`${edited.join(", ")} changed since \`slotform link\` wrote ${edited.length === 1 ? "it" : "them"}; nothing was touched. The pre-link copies are in ${relative(root, recordPath(root))}: put your edits back on top of them by hand, then delete that directory.`,
			"LINK_EDITED",
		);
	}
}
