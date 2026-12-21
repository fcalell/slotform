import { createHash } from "node:crypto";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	rmdirSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join, posix, relative } from "node:path";
import { log } from "@clack/prompts";
import { parseDocument } from "yaml";
import { z } from "zod";
import { isErrno } from "../lib/errno.ts";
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
		: "src/ changed after its last build";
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
	const files = [
		join(root, WORKSPACE_YAML),
		join(root, LOCKFILE),
		...apps.map(({ manifestPath }) => manifestPath),
	];
	assertUntouched(root, record);
	for (const path of files) {
		const rel = relative(root, path);
		if (Object.hasOwn(record.files, rel)) continue;
		const bytes = readBytes(path);
		record.files[rel] = {
			original: bytes === null ? null : bytes.toString("base64"),
			linked: null,
		};
	}
	saveRecord(root, record);

	const fromRoot = toPosix(relative(root, checkout));
	const overrides: Partial<Record<SlotformPackage, string>> = {};
	for (const { dir, manifestPath, pkg } of apps) {
		const linked = linkedInstall(pkg, {
			root: checkout,
			members,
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
	try {
		pnpmInstall(root, [], env);
	} catch (error) {
		restoreOriginals(root, record);
		rmSync(linkBackup(root), { recursive: true, force: true });
		throw new SlotformError(
			`Installing the linked packages failed (${error instanceof Error ? error.message : String(error)}). The manifests, workspace file and lockfile are back as they were before any link; run \`pnpm install\` to match node_modules to them, fix the cause and link again.`,
			"LINK_FAILED",
		);
	}
	for (const path of files) {
		const entry = record.files[relative(root, path)];
		const bytes = readBytes(path);
		if (entry) entry.linked = bytes === null ? null : sha256(bytes);
	}
	saveRecord(root, record);
	clearOptimizerCaches(apps.map(({ dir }) => dir));
	log.success(
		`Linked ${apps.map(({ dir }) => relative(root, dir) || ".").join(", ")} to ${checkout}.`,
	);
}

function restoreOriginals(root: string, record: LinkRecord): void {
	for (const [rel, entry] of Object.entries(record.files)) {
		const path = join(root, rel);
		if (entry.original === null) rmSync(path, { force: true });
		else writeFileSync(path, Buffer.from(entry.original, "base64"));
	}
}

export function unlink(cwd: string, env: NodeJS.ProcessEnv): void {
	const root = installRoot(cwd, env);
	const projects = projectsOf(root, env);
	if (!existsSync(recordPath(root))) {
		throw new SlotformError("The app is not linked.", "NOT_LINKED");
	}
	const record = readRecord(root);
	assertUntouched(root, record);
	restoreOriginals(root, record);
	try {
		pnpmInstall(root, ["--frozen-lockfile"], env);
	} catch (error) {
		throw new SlotformError(
			`The pre-link files are back, but installing from them failed (${error instanceof Error ? error.message : String(error)}). The link record stays in ${relative(root, linkBackup(root))}; fix the install and run \`slotform unlink\` again.`,
			"UNLINK_INCOMPLETE",
		);
	}
	rmSync(linkBackup(root), { recursive: true, force: true });
	clearOptimizerCaches(projects);
	dropEmptyGenerated([...new Set([root, ...projects])]);
	log.success(
		"Unlinked; every app of the install root installs from its lockfile.",
	);
}

const recordSchema = z.object({
	files: z.record(
		z.string(),
		z.object({
			original: z.string().nullable(),
			linked: z.string().nullable(),
		}),
	),
});

type LinkRecord = z.infer<typeof recordSchema>;

const sha256 = (content: Buffer) =>
	createHash("sha256").update(content).digest("hex");

function recordPath(root: string): string {
	return join(linkBackup(root), "record.json");
}

function readBytes(path: string): Buffer | null {
	return existsSync(path) ? readFileSync(path) : null;
}

function readRecord(root: string): LinkRecord {
	const raw = readBytes(recordPath(root));
	if (raw !== null) return recordSchema.parse(JSON.parse(raw.toString()));
	if (existsSync(linkBackup(root))) {
		throw new SlotformError(
			`${linkBackup(root)} holds copies from an older \`slotform link\` without a record: copy its files back over the install root by hand, run pnpm install, then delete it.`,
			"LINK_FAILED",
		);
	}
	return { files: {} };
}

function saveRecord(root: string, record: LinkRecord): void {
	mkdirSync(linkBackup(root), { recursive: true });
	writeFileSync(recordPath(root), JSON.stringify(record));
}

function assertUntouched(root: string, record: LinkRecord): void {
	const edited = Object.entries(record.files).filter(([rel, entry]) => {
		const bytes = readBytes(join(root, rel));
		const now = bytes === null ? null : bytes;
		const original =
			entry.original === null
				? now === null
				: now?.toString("base64") === entry.original;
		const linked =
			entry.linked === null
				? now === null
				: now !== null && sha256(now) === entry.linked;
		return !original && !linked;
	});
	if (edited.length > 0) {
		throw new SlotformError(
			`${edited.map(([rel]) => rel).join(", ")} changed since \`slotform link\` wrote ${edited.length === 1 ? "it" : "them"}; nothing was touched. The pre-link copies are in ${relative(root, recordPath(root))}: put your edits back on top of them by hand, then delete that directory.`,
			"LINK_EDITED",
		);
	}
}
