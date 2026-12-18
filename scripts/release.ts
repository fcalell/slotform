import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	copyFileSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { publicPackages, ROOT } from "./public-packages.ts";

interface Artifact {
	name: string;
	file: string;
	integrity: string;
}

interface ReleaseRecord {
	version: string;
	revision: string;
	artifacts: Artifact[];
}

type RegistryState =
	| { kind: "missing" }
	| { kind: "present"; integrity: string }
	| { kind: "unknown"; reason: string };

const RELEASE_DIR = join(ROOT, ".release");
const RECORD = join(RELEASE_DIR, "record.json");

let unversion: string | undefined;

function stop(message: string): never {
	console.error(`\nrelease: ${message}`);
	if (unversion !== undefined) {
		const back = unversion;
		unversion = undefined;
		spawnSync("git", ["reset", "-q", "--hard", back], { cwd: ROOT });
		spawnSync("git", ["clean", "-fdq"], { cwd: ROOT });
		console.error(
			`release: the version commit is undone; HEAD is ${back} again`,
		);
	}
	process.exit(1);
}

process.on("SIGINT", () => stop("interrupted"));

function step(title: string): void {
	console.log(`\n== ${title}`);
}

function run(command: string, args: string[]): void {
	console.log(`$ ${command} ${args.join(" ")}`);
	const result = spawnSync(command, args, { cwd: ROOT, stdio: "inherit" });
	if (result.status !== 0)
		stop(`${command} ${args.join(" ")} exited ${result.status}`);
}

function output(command: string, args: string[]): string | undefined {
	const result = spawnSync(command, args, {
		cwd: ROOT,
		encoding: "utf8",
		stdio: ["ignore", "pipe", "pipe"],
	});
	return result.status === 0 ? result.stdout.trim() : undefined;
}

function required(command: string, args: string[]): string {
	const value = output(command, args);
	if (value === undefined)
		stop(`${command} ${args.join(" ")} failed: stopping rather than guessing`);
	return value;
}

function version(): string {
	const versions = new Set(publicPackages().map((p) => p.version));
	const [only] = versions;
	if (versions.size !== 1 || only === undefined)
		stop(`the public packages are at ${[...versions].join(", ")}`);
	return only;
}

function integrityOf(file: string): string {
	return `sha512-${createHash("sha512").update(readFileSync(file)).digest("base64")}`;
}

const registry = required("npm", ["config", "get", "registry"]).replace(
	/\/?$/,
	"/",
);

async function registryState(name: string, at: string): Promise<RegistryState> {
	const url = `${registry}${name.replace("/", "%2f")}`;
	let response: Response;
	try {
		response = await fetch(url, {
			headers: { accept: "application/json" },
			signal: AbortSignal.timeout(30_000),
		});
	} catch (error) {
		return { kind: "unknown", reason: `${url}: ${String(error)}` };
	}
	if (response.status === 404) return { kind: "missing" };
	if (response.status !== 200)
		return { kind: "unknown", reason: `${url} answered ${response.status}` };
	const packument = (await response.json()) as {
		versions?: Record<string, { dist?: { integrity?: string } }>;
	};
	const entry = packument.versions?.[at];
	if (entry === undefined) return { kind: "missing" };
	const integrity = entry.dist?.integrity;
	if (integrity === undefined)
		return { kind: "unknown", reason: `${name}@${at} lists no integrity` };
	return { kind: "present", integrity };
}

async function registryStates(
	names: readonly string[],
	at: string,
): Promise<Map<string, RegistryState>> {
	return new Map(
		await Promise.all(
			names.map(async (name) => [name, await registryState(name, at)] as const),
		),
	);
}

function remoteTagTarget(tag: string): string | null {
	const listing = required("git", [
		"ls-remote",
		"--tags",
		"origin",
		`refs/tags/${tag}`,
		`refs/tags/${tag}^{}`,
	]);
	if (listing === "") return null;
	const lines = listing.split("\n").map((line) => line.split("\t"));
	const peeled = lines.find(([, ref]) => ref === `refs/tags/${tag}^{}`);
	return (peeled ?? lines[0])?.[0] ?? null;
}

function publishOrder(names: readonly string[]): string[] {
	const edges = new Map(
		publicPackages().map(({ dir, name }) => {
			const manifest = JSON.parse(
				readFileSync(join(ROOT, dir, "package.json"), "utf8"),
			) as Record<string, Record<string, string> | undefined>;
			const deps = [
				"dependencies",
				"peerDependencies",
				"optionalDependencies",
			].flatMap((field) => Object.keys(manifest[field] ?? {}));
			return [name, deps.filter((dep) => names.includes(dep))];
		}),
	);
	const order: string[] = [];
	const visiting = new Set<string>();
	const visit = (name: string): void => {
		if (order.includes(name) || visiting.has(name)) return;
		visiting.add(name);
		for (const dep of edges.get(name) ?? []) visit(dep);
		order.push(name);
	};
	for (const name of [...names].sort()) visit(name);
	return order;
}

const ALLOWED_VERSION_CHANGES = [
	/^(packages|plugins)\/[^/]+\/(package\.json|CHANGELOG\.md)$/,
	/^\.changeset\/[^/]+\.md$/,
	/^pnpm-lock\.yaml$/,
];

function versionCommit(tag: string): void {
	const status = spawnSync("git", ["status", "--porcelain", "-uall"], {
		cwd: ROOT,
		encoding: "utf8",
	});
	if (status.status !== 0)
		stop("git status failed: stopping rather than guessing");
	const changed = status.stdout
		.split("\n")
		.filter(Boolean)
		.map((line) => line.slice(3));
	const unexpected = changed.filter(
		(path) => !ALLOWED_VERSION_CHANGES.some((rule) => rule.test(path)),
	);
	if (unexpected.length > 0)
		stop(
			`changeset version changed files a version commit never holds: ${unexpected.join(", ")}`,
		);
	run("git", ["add", "-A", "--", ...changed]);
	run("git", ["commit", "-m", `chore: release ${tag}`]);
}

function prove(at: string, revision: string): ReleaseRecord {
	step("Prove");
	rmSync(RELEASE_DIR, { recursive: true, force: true });
	run("pnpm", ["turbo", "run", "build"]);
	run("pnpm", ["check"]);
	const check = join(RELEASE_DIR, "check");
	run("node", ["scripts/release-check.ts", "--no-build", "--out", check]);
	if (required("git", ["status", "--porcelain"]) !== "")
		stop(
			"the proof changed tracked files: the revision is not what was proven",
		);
	const tarballs = join(RELEASE_DIR, "tarballs");
	mkdirSync(tarballs, { recursive: true });
	const packed = readdirSync(join(check, "tarballs"));
	const artifacts = publicPackages().map(({ name }) => {
		const file = `${name.replace("@", "").replace("/", "-")}-${at}.tgz`;
		if (!packed.includes(file)) stop(`the proof packed no ${file}`);
		copyFileSync(join(check, "tarballs", file), join(tarballs, file));
		return { name, file, integrity: integrityOf(join(tarballs, file)) };
	});
	const record: ReleaseRecord = { version: at, revision, artifacts };
	writeFileSync(RECORD, `${JSON.stringify(record, null, "\t")}\n`);
	return record;
}

function unresolved(
	record: ReleaseRecord,
	states: Map<string, RegistryState>,
): string[] {
	return record.artifacts.flatMap(({ name, file, integrity }) => {
		const path = join(RELEASE_DIR, "tarballs", file);
		if (!existsSync(path))
			return [`${name}: the proven tarball ${file} is gone`];
		if (integrityOf(path) !== integrity)
			return [`${name}: the local tarball ${file} no longer matches its proof`];
		const state = states.get(name);
		if (state === undefined || state.kind === "unknown")
			return [`${name}: registry lookup failed (${state?.reason ?? "none"})`];
		if (state.kind === "present" && state.integrity !== integrity)
			return [
				`${name}@${record.version}: the registry holds ${state.integrity}, the proof is ${integrity}`,
			];
		return [];
	});
}

step("Preflight");
if (output("git", ["branch", "--show-current"]) !== "master")
	stop("not on master");
if (required("git", ["status", "--porcelain"]) !== "")
	stop("the tree is not clean");
run("git", ["fetch", "origin", "master", "--tags"]);
const head = required("git", ["rev-parse", "HEAD"]);
const upstream = required("git", ["rev-parse", "origin/master"]);
if (
	spawnSync("git", ["merge-base", "--is-ancestor", upstream, head], {
		cwd: ROOT,
	}).status !== 0
)
	stop(
		"origin/master holds commits this checkout lacks: settle any unfinished release first, then git pull --ff-only",
	);
if (output("npm", ["whoami"]) === undefined)
	stop(`npm whoami failed against ${registry}: run npm login`);

const names = publicPackages().map(({ name }) => name);
let record: ReleaseRecord | undefined = existsSync(RECORD)
	? (JSON.parse(readFileSync(RECORD, "utf8")) as ReleaseRecord)
	: undefined;

if (record !== undefined) {
	step(`Resume v${record.version}`);
	if (record.revision !== head)
		stop(
			`an unfinished release of v${record.version} was proven at ${record.revision}, and HEAD is ${head}: check that revision out to settle it`,
		);
	const recorded = record.artifacts.map(({ name }) => name).sort();
	if (recorded.join() !== [...names].sort().join())
		stop(
			`the recorded release holds ${recorded.join(", ")}, the public packages are ${names.join(", ")}`,
		);
} else {
	step("Install");
	run("pnpm", ["install", "--frozen-lockfile"]);
	step("Version");
	const pending = readdirSync(join(ROOT, ".changeset")).filter(
		(file) => file.endsWith(".md") && file !== "README.md",
	);
	const major = pending.filter((file) =>
		/^"[^"]+":\s*major\s*$/m.test(
			readFileSync(join(ROOT, ".changeset", file), "utf8"),
		),
	);
	if (version().startsWith("0.") && major.length > 0)
		stop(
			`on 0.x a breaking change bumps the minor (README.md#the-version-rule), and these changesets declare major: ${major.join(", ")}`,
		);
	if (pending.length > 0) {
		unversion = head;
		run("pnpm", ["changeset", "version"]);
		versionCommit(`v${version()}`);
	}
	const at = version();
	const states = await registryStates(names, at);
	const unknown = [...states].flatMap(([name, s]) =>
		s.kind === "unknown" ? [`  ${name}: ${s.reason}`] : [],
	);
	if (unknown.length > 0)
		stop(
			`the registry could not say whether it holds v${at}:\n${unknown.join("\n")}`,
		);
	const present = names.filter((name) => states.get(name)?.kind === "present");
	if (present.length > 0) {
		const tagged = remoteTagTarget(`v${at}`);
		if (present.length === names.length && tagged !== null)
			stop(
				`v${at} is on the registry and tagged on origin at ${tagged}, and no changeset is pending: nothing to release`,
			);
		stop(
			`the registry holds ${present.length} of ${names.length} packages at v${at} and this checkout has no proof of the artifacts they came from. Unresolved:\n${names.map((name) => `  ${name}: ${states.get(name)?.kind}`).join("\n")}\nCompare each published tarball with a build of the release revision before deciding; a partial set is not a release.`,
		);
	}
	record = prove(at, required("git", ["rev-parse", "HEAD"]));
	unversion = undefined;
}

const tag = `v${record.version}`;
step("Reconcile");
const before = await registryStates(names, record.version);
const blocked = unresolved(record, before);
if (blocked.length > 0)
	stop(
		`${tag} cannot continue: these artifacts are unresolved, and nothing more is published or tagged:\n${blocked.map((line) => `  ${line}`).join("\n")}`,
	);
const missing = names.filter((name) => before.get(name)?.kind === "missing");
console.log(
	`${names.length - missing.length} of ${names.length} packages already hold the proven ${tag}`,
);

if (missing.length > 0) {
	step("Publish");
	for (const name of publishOrder(missing)) {
		const artifact = record.artifacts.find((a) => a.name === name);
		if (artifact === undefined) stop(`no proven artifact for ${name}`);
		run("npm", [
			"publish",
			join(RELEASE_DIR, "tarballs", artifact.file),
			"--access",
			"public",
		]);
	}
}

step("Verify");
const after = await registryStates(names, record.version);
const still = [
	...unresolved(record, after),
	...names
		.filter((name) => after.get(name)?.kind !== "present")
		.map((name) => `${name}: not on the registry after publishing`),
];
if (still.length > 0)
	stop(
		`${tag} is not complete on the registry; nothing is tagged:\n${still.map((line) => `  ${line}`).join("\n")}`,
	);

step("Record");
const local = output("git", [
	"rev-parse",
	"-q",
	"--verify",
	`refs/tags/${tag}^{commit}`,
]);
if (local !== undefined && local !== record.revision)
	stop(`the local tag ${tag} points at ${local}, not ${record.revision}`);
const remote = remoteTagTarget(tag);
if (remote !== null && remote !== record.revision)
	stop(`origin's tag ${tag} points at ${remote}, not ${record.revision}`);
if (local === undefined)
	run("git", ["tag", "-a", tag, "-m", tag, record.revision]);
run("git", [
	"push",
	"--atomic",
	"origin",
	`${record.revision}:refs/heads/master`,
	`refs/tags/${tag}`,
]);
if (remoteTagTarget(tag) !== record.revision)
	stop(
		`origin's tag ${tag} does not point at ${record.revision} after the push`,
	);
rmSync(RELEASE_DIR, { recursive: true, force: true });

step("Smoke");
console.log(
	`${tag} is published from ${record.revision}. Smoke it from the registry as README.md#after-publishing describes.`,
);
