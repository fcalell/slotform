import { spawn, spawnSync } from "node:child_process";
import {
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { parse } from "yaml";
import {
	PLUGIN_NAMES,
	pluginPackage,
} from "../packages/cli/src/lib/first-party.ts";
import { linkBackup } from "../packages/cli/src/lib/install.ts";
import { isRecord } from "../packages/cli/src/lib/is-record.ts";
import type { Manifest as PackageManifest } from "../packages/cli/src/lib/manifest.ts";
import {
	isSlotformPackage,
	type SlotformPackage,
	slotformClosure,
	slotformEdges,
} from "../packages/cli/src/lib/slotform-packages.ts";
import { packageJsonTemplate } from "../packages/cli/src/templates/package-json.ts";
import { connection, onDatabase } from "../plugins/db/src/postgres/url.ts";
import { publicPackages, ROOT } from "./public-packages.ts";

type Boot =
	| { kind: "static" }
	| { kind: "node"; paths: readonly string[] }
	| { kind: "worker"; paths: readonly string[] }
	| { kind: "expo"; platform: "android" | "ios" };

interface Consumer {
	name: string;
	plugins: string;
	build: readonly string[];
	external?: boolean;
	edits?: Record<string, Record<string, string>>;
	database?: "postgres";
	files?: Record<string, string>;
	before?: readonly (readonly string[])[];
	boot?: Boot;
	review?: boolean;
}

const EXTERNAL = { name: "probe", package: "slotform-plugin-probe" };
const BOOT_PORT = 8821;
const DEV_PORT = 8824;

const CONFIG = "slotform.config.ts";
const POSTGRES_VAR = "SLOTFORM_RELEASE_POSTGRES";
const postgres = process.env[POSTGRES_VAR] ?? "";
const AUTH_CALLBACKS = "src/worker/plugins/auth.ts";

function callbacks(organization: boolean): string {
	return [
		`import type { AuthCallbacks } from "@slotform/auth/runtime";`,
		"",
		"const callbacks: AuthCallbacks = {",
		"\tasync sendOTP({ email, type }) {",
		`\t\tconsole.log(\`code for \${email} (\${type})\`);`,
		"\t},",
		...(organization
			? [
					"\tasync sendInvitation({ invitationId, email }) {",
					`\t\tconsole.log(\`invitation \${invitationId} for \${email}\`);`,
					"\t},",
				]
			: []),
		"};",
		"",
		"export default callbacks;",
		"",
	].join("\n");
}

const CONSUMERS: Consumer[] = [
	{
		name: "static",
		plugins: "vite,react,react-ui",
		build: ["slotform", "build"],
		boot: { kind: "static" },
	},
	{
		name: "static-review",
		plugins: "vite,react,react-ui,screens",
		build: ["slotform", "build"],
		boot: { kind: "static" },
		review: true,
	},
	{
		name: "external",
		plugins: "vite,react,react-ui",
		build: ["slotform", "build"],
		external: true,
	},
	{
		name: "web",
		plugins: "cloudflare,db,auth,api,query,vite,react,react-ui,screens",
		build: ["slotform", "build"],
		files: { [AUTH_CALLBACKS]: callbacks(false) },
		boot: { kind: "worker", paths: ["/", "/api/auth/get-session"] },
	},
	{
		name: "node",
		plugins: "node,db,auth,api,query,vite,react,react-ui,screens",
		build: ["slotform", "build"],
		edits: { [CONFIG]: { "organization: false": "organization: true" } },
		before: [["slotform", "db", "generate"]],
		files: { [AUTH_CALLBACKS]: callbacks(true) },
		boot: { kind: "node", paths: ["/", "/api/auth/get-session"] },
	},
	{
		name: "node-postgres",
		plugins: "node,db,auth,api,query,vite,react,react-ui",
		build: ["slotform", "build"],
		edits: {
			[CONFIG]: {
				"organization: false": "organization: true",
				'dialect: "sqlite"': 'dialect: "postgres"',
				'path: "./data/app.sqlite"': 'urlVar: "DATABASE_URL"',
			},
		},
		before: [["slotform", "db", "generate"]],
		files: {
			[AUTH_CALLBACKS]: callbacks(true),
			"src/schema/index.ts": [
				...["", "/organization"].map(
					(set) => `export * from "@slotform/auth/schema/postgres${set}";`,
				),
				"",
				readFileSync(
					join(ROOT, "plugins/db/templates/schema-postgres.ts"),
					"utf8",
				),
			].join("\n"),
		},
		database: "postgres",
		boot: { kind: "node", paths: ["/", "/api/auth/get-session"] },
	},
	{
		name: "native",
		plugins: "expo,db,auth,api,query,cloudflare",
		build: ["expo", "export", "--platform", "android"],
		boot: { kind: "expo", platform: "android" },
	},
];

const { values } = parseArgs({
	options: {
		out: { type: "string" },
		only: { type: "string" },
		keep: { type: "boolean", default: false },
		"no-build": { type: "boolean", default: false },
		"skip-postgres": { type: "boolean", default: false },
	},
});

const only = values.only?.split(",");
const unknown = only?.filter((name) => !CONSUMERS.some((c) => c.name === name));
if (unknown && unknown.length > 0) {
	throw new Error(
		`--only names no consumer: ${unknown.join(", ")} (the consumers: ${CONSUMERS.map((c) => c.name).join(", ")})`,
	);
}

const chosen = CONSUMERS.filter((c) => !only || only.includes(c.name));
const skipped = values["skip-postgres"]
	? chosen.filter((c) => c.database === "postgres")
	: [];
const consumers = chosen.filter((c) => !skipped.includes(c));
const unserved = postgres === "" ? consumers.filter((c) => c.database) : [];
if (unserved.length > 0)
	throw new Error(
		`${unserved.map((c) => c.name).join(", ")} needs a PostgreSQL server, and ${POSTGRES_VAR} names none: set it to a URL whose role has CREATEDB, or pass --skip-postgres to leave ${unserved.length === 1 ? "that consumer" : "those consumers"} unproven`,
	);

if (
	values.out !== undefined &&
	existsSync(values.out) &&
	readdirSync(values.out).length > 0
)
	throw new Error(
		`--out ${values.out} is not empty: name a new or empty directory, so no earlier evidence is counted or removed`,
	);
const out = resolve(
	values.out ?? mkdtempSync(join(tmpdir(), "slotform-release-check-")),
);
const tarballs = join(out, "tarballs");
const logs = join(out, "logs");
mkdirSync(tarballs, { recursive: true });
mkdirSync(logs, { recursive: true });

const failures: string[] = [];
const fail = (message: string): void => {
	failures.push(message);
	console.error(`FAIL ${message}`);
};
const ran: string[] = [];

function run(
	log: string,
	command: string,
	args: string[],
	cwd: string = ROOT,
	env: NodeJS.ProcessEnv = {},
): boolean {
	console.log(`$ ${command} ${args.join(" ")}   (${log}.log)`);
	const result = spawnSync(command, args, {
		cwd,
		encoding: "utf8",
		env: { ...process.env, ...env },
	});
	writeFileSync(
		join(logs, `${log}.log`),
		`${result.stdout ?? ""}${result.stderr ?? ""}`,
	);
	if (result.status !== 0) {
		fail(
			`${command} ${args.join(" ")} exited ${result.status}, see ${log}.log`,
		);
		return false;
	}
	return true;
}

type Manifest = PackageManifest & {
	name: string;
	version: string;
	license?: string;
	repository?: { directory?: string };
	publishConfig?: { access?: string };
	bin?: Record<string, string>;
	exports?: Record<string, unknown>;
	files?: string[];
};

function walk(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.name === "node_modules"
			? []
			: entry.isDirectory()
				? walk(join(dir, entry.name))
				: [join(dir, entry.name)],
	);
}

function targets(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (value && typeof value === "object")
		return Object.values(value).flatMap(targets);
	return [];
}

function matchesPattern(pattern: string, file: string): boolean {
	const [head = "", tail = ""] = pattern.split("*");
	return (
		file.length >= head.length + tail.length &&
		file.startsWith(head) &&
		file.endsWith(tail)
	);
}

function staleDist(packageDir: string, shipped: string[]): string[] {
	const root = join(ROOT, packageDir);
	const tsc = (flag: string): string => {
		const result = spawnSync(
			"pnpm",
			["exec", "tsc", "-p", "tsconfig.build.json", flag],
			{ cwd: root, encoding: "utf8" },
		);
		if (result.status !== 0)
			throw new Error(`tsc ${flag} failed in ${packageDir}: ${result.stdout}`);
		return result.stdout;
	};
	const { compilerOptions } = JSON.parse(tsc("--showConfig")) as {
		compilerOptions: { rootDir: string; outDir: string };
	};
	const rootDir = resolve(root, compilerOptions.rootDir);
	const outDir = relative(root, resolve(root, compilerOptions.outDir));
	const built = new Set(
		tsc("--listFilesOnly")
			.split("\n")
			.filter(
				(file) => file.startsWith(`${rootDir}/`) && !file.endsWith(".d.ts"),
			)
			.map((file) =>
				join(outDir, relative(rootDir, file).replace(/\.[cm]?tsx?$/, "")),
			),
	);
	const output = /\.(d\.ts(\.map)?|js(\.map)?)$/;
	return shipped.filter(
		(file) => output.test(file) && !built.has(file.replace(output, "")),
	);
}

function tarballName(name: string, version: string): string {
	return `${name.replace("@", "").replace("/", "-")}-${version}.tgz`;
}

if (!values["no-build"]) run("build", "pnpm", ["turbo", "run", "build"]);

const publicList = publicPackages();
const publicDirs = publicList.flatMap(({ dir }) => ["--filter", dir]);

const packed = run("pack", "pnpm", [
	"-r",
	...publicDirs,
	"pack",
	"--pack-destination",
	tarballs,
]);

const unpacked = join(out, "unpacked");
const seen = new Map<string, Manifest>();
const rows: string[] = [];
for (const file of packed
	? readdirSync(tarballs)
			.filter((f) => f.endsWith(".tgz"))
			.sort()
	: []) {
	const dir = join(unpacked, file.replace(/\.tgz$/, ""));
	mkdirSync(dir, { recursive: true });
	run(`untar-${file}`, "tar", ["-xzf", join(tarballs, file), "-C", dir]);
	const pkgDir = join(dir, "package");
	const manifest = JSON.parse(
		readFileSync(join(pkgDir, "package.json"), "utf8"),
	) as Manifest;
	const label = manifest.name;
	if (seen.has(label)) fail(`${label} is packed twice`);
	seen.set(label, manifest);
	const files = walk(pkgDir).map((f) => f.slice(pkgDir.length + 1));
	const shipped = new Set(files);

	if (manifest.license !== "MIT") fail(`${label} has no MIT license field`);
	if (!shipped.has("LICENSE")) fail(`${label} ships no LICENSE`);
	if (!manifest.repository?.directory)
		fail(`${label} has no repository.directory`);
	if (manifest.publishConfig?.access !== "public")
		fail(`${label} has no publishConfig.access "public"`);
	if (/workspace:|link:|file:/.test(JSON.stringify(manifest)))
		fail(`${label} keeps a workspace, link or file range after pack`);
	if (files.some((f) => /\.test\./.test(f))) fail(`${label} ships a test file`);
	const packageDir = publicList.find((p) => p.name === label)?.dir;
	if (packageDir === undefined) {
		fail(`${label} is packed but is no public package of this workspace`);
		continue;
	}
	const source = join(ROOT, packageDir);
	const dist = files.filter((f) => f.startsWith("dist/"));
	if (dist.length > 0) {
		const stale = staleDist(packageDir, dist);
		if (stale.length > 0)
			fail(
				`${label} ships ${stale.length} file(s) under dist/ that no source builds (${stale.slice(0, 5).join(", ")}${stale.length > 5 ? ", ..." : ""}): delete ${packageDir}/dist and rebuild`,
			);
	}
	for (const bin of Object.values(manifest.bin ?? {})) {
		if (!shipped.has(bin.replace(/^\.\//, "")))
			fail(`${label} bin ${bin} is not in the tarball`);
	}
	const workspaceFiles = walk(source)
		.map((f) => f.slice(source.length + 1))
		.filter(
			(f) =>
				manifest.files === undefined ||
				manifest.files.some(
					(entry) => f === entry || f.startsWith(`${entry}/`),
				),
		);
	for (const [key, value] of Object.entries(manifest.exports ?? {})) {
		for (const target of targets(value)) {
			const path = target.replace(/^\.\//, "");
			if (!path.includes("*")) {
				if (!shipped.has(path))
					fail(`${label} exports ${key} -> ${target} is missing`);
				continue;
			}
			const intended = workspaceFiles.filter((f) => matchesPattern(path, f));
			if (intended.length === 0)
				fail(`${label} exports ${key} -> ${target} matches no built file`);
			const absent = intended.filter((f) => !shipped.has(f));
			if (absent.length > 0)
				fail(
					`${label} exports ${key} -> ${target} lacks ${absent.length} file(s) the build made (${absent.slice(0, 3).join(", ")})`,
				);
		}
	}
	for (const dir of ["guide", "templates"]) {
		if (!manifest.files?.includes(dir)) continue;
		const absent = workspaceFiles.filter(
			(f) => f.startsWith(`${dir}/`) && !shipped.has(f),
		);
		if (absent.length > 0) fail(`${label} does not ship ${absent.join(", ")}`);
	}
	rows.push(
		`${label}@${manifest.version}  ${statSync(join(tarballs, file)).size} bytes  ${files.length} files`,
	);
}

const expected = publicList.map(({ name }) => name).sort();
for (const name of expected)
	if (packed && !seen.has(name))
		fail(`${name} is a public package and was not packed`);
const versions = new Set([...seen.values()].map((m) => m.version));
if (versions.size > 1) fail("the public packages are not at one version");
const [releaseVersion = ""] = versions;

function closureOf(roots: Iterable<SlotformPackage>): SlotformPackage[] {
	return slotformClosure(roots, (name) => {
		const manifest = seen.get(name);
		if (manifest === undefined) throw new Error(`${name} was not packed`);
		return manifest;
	});
}

function slotformDependencies(manifest: PackageManifest): SlotformPackage[] {
	return [
		...slotformEdges(manifest),
		...Object.keys(manifest.devDependencies ?? {}).filter(isSlotformPackage),
	];
}

const initialized = slotformDependencies(
	JSON.parse(packageJsonTemplate({ name: "consumer", workspace: false })),
);

function overrides(
	names: Iterable<SlotformPackage>,
	extra: Record<string, string> = {},
): string {
	const entries = {
		...Object.fromEntries(
			[...names].map((name) => [
				name,
				`file:${join(tarballs, tarballName(name, releaseVersion))}`,
			]),
		),
		...extra,
	};
	return `overrides:\n${Object.entries(entries)
		.map(([name, spec]) => `  "${name}": "${spec}"`)
		.join("\n")}\nblockExoticSubdeps: false\n`;
}

function lockedSlotform(lockfile: string): Map<string, string[]> {
	const lock: unknown = parse(readFileSync(lockfile, "utf8"));
	const snapshots = isRecord(lock) ? lock.snapshots : undefined;
	const specs = new Map<string, string[]>();
	for (const key of Object.keys(isRecord(snapshots) ? snapshots : {})) {
		const match = /^(@slotform\/[a-z-]+)@([^(]+)/.exec(key);
		if (!match?.[1] || !match[2]) continue;
		specs.set(match[1], [...(specs.get(match[1]) ?? []), match[2]]);
	}
	return specs;
}

function expectedClosure(
	consumer: Consumer,
	extra: readonly SlotformPackage[],
): SlotformPackage[] {
	return closureOf([
		...initialized,
		...(consumer.plugins.split(",").map(pluginPackage) as SlotformPackage[]),
		...extra,
	]);
}

function checkInstall(
	consumer: Consumer,
	dir: string,
	expected: readonly SlotformPackage[],
): void {
	const locked = lockedSlotform(join(dir, "pnpm-lock.yaml"));
	if (locked.size === 0)
		fail(`${consumer.name}: its lockfile names no Slotform package`);
	for (const [name, specs] of locked) {
		if (specs.length !== 1)
			fail(`${consumer.name}: ${specs.length} copies of ${name}`);
		for (const spec of specs) {
			if (spec.startsWith("link:"))
				fail(`${consumer.name}: ${name} is linked (${spec})`);
			else if (!spec.startsWith("file:"))
				fail(
					`${consumer.name}: ${name} resolved ${spec} from the registry, not the proven tarball`,
				);
			else if (!spec.endsWith(tarballName(name, releaseVersion)))
				fail(`${consumer.name}: ${name} resolved another file (${spec})`);
		}
	}
	const missing = expected.filter((n) => !locked.has(n));
	if (missing.length > 0)
		fail(
			`${consumer.name}: the lockfile lacks ${missing.join(", ")}, which its plugins require`,
		);
	const incidental = [...locked.keys()].filter(
		(n) => !expected.includes(n as SlotformPackage),
	);
	if (incidental.length > 0)
		fail(
			`${consumer.name}: the lockfile holds ${incidental.join(", ")}, which nothing it uses requires`,
		);
	const du = spawnSync("du", ["-sk", join(dir, "node_modules")], {
		encoding: "utf8",
	});
	const megabytes = Math.round(Number.parseInt(du.stdout, 10) / 1024);
	console.log(
		`  ${locked.size} Slotform packages locked, each from its tarball; node_modules ${megabytes} MB`,
	);
}

const SECRET = "release-check-secret-release-check-secret";
const ORIGIN = `http://127.0.0.1:${BOOT_PORT}`;
const DEV_ORIGIN = `http://localhost:${DEV_PORT}`;

interface Answer {
	status: number;
	body: string;
}

type Answers = Map<string, Answer>;

async function answer(
	url: string,
	headers: Record<string, string>,
	within: number,
): Promise<Answer | null> {
	const deadline = Date.now() + within;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(url, {
				headers,
				signal: AbortSignal.timeout(within),
			});
			return { status: response.status, body: await response.text() };
		} catch {
			await new Promise((r) => setTimeout(r, 500));
		}
	}
	return null;
}

function shown(reply: Answer | null): string {
	return reply === null
		? "no answer"
		: `${reply.status} ${reply.body.slice(0, 60).replace(/\s+/g, " ")}`;
}

async function served(
	label: string,
	command: string,
	args: readonly string[],
	cwd: string,
	env: NodeJS.ProcessEnv,
	probe: () => Promise<string | null>,
): Promise<boolean> {
	const log = `consumer-${label}-boot.log`;
	const server = spawn(command, args, {
		cwd,
		env: { PATH: process.env.PATH, HOME: process.env.HOME, ...env },
		stdio: ["ignore", "pipe", "pipe"],
		detached: true,
	});
	const lines: string[] = [`$ ${command} ${args.join(" ")}\n`];
	server.stdout.on("data", (d) => lines.push(String(d)));
	server.stderr.on("data", (d) => lines.push(String(d)));
	const exited = new Promise<void>((done) => server.once("exit", () => done()));
	const failure = await probe();
	if (server.pid !== undefined) process.kill(-server.pid, "SIGTERM");
	await Promise.race([exited, new Promise((r) => setTimeout(r, 5_000))]);
	writeFileSync(join(logs, log), lines.join(""));
	if (failure !== null) {
		fail(`${label}: ${failure}, see ${log}`);
		return false;
	}
	return true;
}

async function paths(
	origin: string,
	list: readonly string[],
	within: number,
	answers: Answers,
): Promise<string | null> {
	for (const path of list) {
		const reply = await answer(`${origin}${path}`, {}, within);
		if (reply?.status !== 200)
			return `${path} did not answer 200 (${shown(reply)})`;
		answers.set(path, reply);
		console.log(`  boot: ${path} answered ${shown(reply)}`);
	}
	return null;
}

async function expoStart(
	origin: string,
	platform: "android" | "ios",
	answers: Answers,
): Promise<string | null> {
	const manifest = await answer(
		`${origin}/`,
		{
			"expo-platform": platform,
			accept: "application/expo+json,application/json",
		},
		120_000,
	);
	if (manifest?.status !== 200)
		return `the dev server did not answer its ${platform} manifest (${shown(manifest)})`;
	let url: string | undefined;
	try {
		url = (JSON.parse(manifest.body) as { launchAsset?: { url?: string } })
			.launchAsset?.url;
	} catch {
		url = undefined;
	}
	if (url === undefined)
		return `the ${platform} manifest names no launch asset (${shown(manifest)})`;
	const local = new URL(url);
	const bundle = await answer(
		`${origin}${local.pathname}${local.search}`,
		{},
		300_000,
	);
	if (bundle?.status !== 200 || bundle.body.length === 0)
		return `the ${platform} bundle did not build (${shown(bundle)})`;
	answers.set("manifest", manifest);
	answers.set("bundle", bundle);
	console.log(
		`  boot: the ${platform} manifest and its ${Math.round(bundle.body.length / 1024)} KB bundle answered`,
	);
	return null;
}

async function onServer(
	action: "create" | "drop",
	database: string,
): Promise<boolean> {
	const client = connection(postgres);
	try {
		await client.connect();
		await client.query(`${action} database ${database}`);
		return true;
	} catch (error) {
		fail(
			`could not ${action} the database ${database}: ${error instanceof Error ? error.message : String(error)}`,
		);
		return false;
	} finally {
		await client.end();
	}
}

const databaseEnv = (database: string): NodeJS.ProcessEnv => ({
	DATABASE_URL: onDatabase(postgres, database),
});

function usePostgresDriver(name: string, dir: string): boolean {
	const drivers = seen.get("@slotform/db")?.peerDependencies ?? {};
	return (
		run(`${name}-drop-sqlite`, "pnpm", ["remove", "better-sqlite3"], dir) &&
		run(`${name}-add-pg`, "pnpm", ["add", `pg@${drivers.pg}`], dir) &&
		run(`${name}-add-pg-types`, "pnpm", ["add", "-D", "@types/pg"], dir)
	);
}

async function boot(
	consumer: Consumer,
	dir: string,
	label: string,
	answers: Answers,
	database: NodeJS.ProcessEnv,
): Promise<boolean> {
	const plan = consumer.boot;
	if (plan === undefined) return true;
	if (plan.kind === "static") {
		const pages = walk(join(dir, "dist")).filter((f) =>
			f.endsWith("index.html"),
		);
		if (pages.length === 0) {
			fail(`${label}: the build wrote no index.html under dist/`);
			return false;
		}
		console.log(`  boot: ${relative(dir, pages[0] ?? "")} built`);
		return true;
	}
	const place = join(out, "boot", label);
	if (plan.kind === "node") {
		cpSync(join(dir, "dist"), join(place, "dist"), { recursive: true });
		return served(
			label,
			"node",
			["dist/server/server.mjs"],
			place,
			{
				PORT: String(BOOT_PORT),
				HOST: "127.0.0.1",
				DB_FILE: join(place, "app.sqlite"),
				AUTH_SECRET: SECRET,
				APP_URL: ORIGIN,
				...database,
			},
			() => paths(ORIGIN, plan.paths, 30_000, answers),
		);
	}
	if (plan.kind === "worker")
		return served(
			label,
			"pnpm",
			[
				"exec",
				"wrangler",
				"dev",
				"--config",
				".slotform/wrangler.toml",
				"--ip",
				"127.0.0.1",
				"--port",
				String(BOOT_PORT),
				"--persist-to",
				join(place, "state"),
				"--var",
				`AUTH_SECRET:${SECRET}`,
				"--var",
				`APP_URL:${ORIGIN}`,
				"--show-interactive-dev-session=false",
			],
			dir,
			{ CI: "1", WRANGLER_SEND_METRICS: "false" },
			() => paths(ORIGIN, plan.paths, 120_000, answers),
		);
	return served(
		label,
		"pnpm",
		["exec", "expo", "start", "--port", String(BOOT_PORT), "--localhost"],
		dir,
		{ CI: "1", EXPO_NO_TELEMETRY: "1", EXPO_OFFLINE: "1" },
		() => expoStart(ORIGIN, plan.platform, answers),
	);
}

const DEV_PORTS: Record<string, string> = {
	"vite()": `vite({ port: ${DEV_PORT} })`,
	"node()": `node({ port: ${DEV_PORT + 1} })`,
};

function shapeOf(value: unknown): string {
	if (value === null) return "null";
	if (Array.isArray(value))
		return value.length === 0 ? "[]" : `[${shapeOf(value[0])}]`;
	if (typeof value === "object")
		return `{${Object.keys(value)
			.sort()
			.map((key) => `${key}:${shapeOf(Reflect.get(value, key))}`)
			.join(",")}}`;
	return typeof value;
}

function bodyShape(body: string): string {
	try {
		return shapeOf(JSON.parse(body));
	} catch {
		return /^\s*<(!doctype html|html)/i.test(body) ? "html" : "text";
	}
}

async function devStart(
	consumer: Consumer,
	twin: string,
	packedAnswers: Answers,
	database: NodeJS.ProcessEnv,
): Promise<boolean> {
	const plan = consumer.boot;
	if (plan === undefined || plan.kind === "static") return true;
	const label = `${consumer.name}-linked`;
	const answers: Answers = new Map();
	let started: boolean;
	if (plan.kind === "expo") {
		started = await served(
			label,
			"pnpm",
			["exec", "expo", "start", "--port", String(DEV_PORT), "--localhost"],
			twin,
			{ CI: "1", EXPO_NO_TELEMETRY: "1", EXPO_OFFLINE: "1" },
			() => expoStart(DEV_ORIGIN, plan.platform, answers),
		);
	} else {
		const config = join(twin, "slotform.config.ts");
		let text = readFileSync(config, "utf8");
		for (const [call, configured] of Object.entries(DEV_PORTS))
			text = text.replace(call, configured);
		writeFileSync(config, text);
		started = await served(
			label,
			"pnpm",
			["exec", "slotform", "dev"],
			twin,
			{
				CI: "1",
				WRANGLER_SEND_METRICS: "false",
				AUTH_SECRET: SECRET,
				APP_URL: DEV_ORIGIN,
				DB_FILE: join(twin, "data", "dev.sqlite"),
				...database,
			},
			() => paths(DEV_ORIGIN, plan.paths, 180_000, answers),
		);
	}
	if (!started) return false;
	const differ = [...packedAnswers].flatMap(([path, packed]) => {
		const linked = answers.get(path);
		if (linked === undefined) return [`${path} (no linked answer)`];
		const shapes = [bodyShape(packed.body), bodyShape(linked.body)];
		return packed.status === linked.status && shapes[0] === shapes[1]
			? []
			: [
					`${path} (packed ${packed.status} ${shapes[0]}, linked ${linked.status} ${shapes[1]})`,
				];
	});
	if (differ.length > 0) {
		fail(
			`${consumer.name}: the linked dev servers answer otherwise than the packed start: ${differ.join("; ")}`,
		);
		return false;
	}
	console.log(
		`  linked dev: ${[...answers.keys()].join(", ")} answered as the packed start did, status and shape`,
	);
	return true;
}

function review(consumer: Consumer, dir: string): boolean {
	const log = `consumer-${consumer.name}-review`;
	if (!run(log, "pnpm", ["exec", "slotform", "screens", "test", "--all"], dir))
		return false;
	const counted = /(\d+) cases executed[^\n]*/.exec(
		readFileSync(join(logs, `${log}.log`), "utf8"),
	);
	if (counted === null || Number(counted[1]) === 0) {
		fail(`${consumer.name}: screens test --all executed no case`);
		return false;
	}
	console.log(`  review: ${counted[0]}`);
	return true;
}

function fingerprint(dir: string): Map<string, string> {
	const generated = join(dir, ".slotform");
	const skipped = [join(generated, "types"), linkBackup(dir)];
	const prints = new Map<string, string>();
	for (const file of existsSync(generated) ? walk(generated) : []) {
		if (skipped.some((path) => file.startsWith(`${path}/`))) continue;
		const path = relative(dir, file);
		prints.set(path, readFileSync(file, "utf8").replaceAll(dir, "<app>"));
	}
	return prints;
}

function compare(
	consumer: Consumer,
	packedPrint: Map<string, string>,
	linkedPrint: Map<string, string>,
): void {
	const paths = [...new Set([...packedPrint.keys(), ...linkedPrint.keys()])];
	const differ = paths
		.filter((path) => packedPrint.get(path) !== linkedPrint.get(path))
		.map((path) =>
			!packedPrint.has(path)
				? `${path} (linked only)`
				: !linkedPrint.has(path)
					? `${path} (packed only)`
					: path,
		);
	if (differ.length > 0)
		fail(
			`${consumer.name}: the packed and linked consumers differ in ${differ.join(", ")}`,
		);
	else
		console.log(
			`  linked: its ${paths.length} generated files match the packed consumer's`,
		);
}

function steps(
	consumer: Consumer,
	dir: string,
	label: string,
	install: readonly string[],
	build: boolean,
): Map<string, string> | null {
	const name = `consumer-${label}`;
	let ok = run(`${name}-install`, install[0] ?? "pnpm", install.slice(1), dir);
	if (ok)
		ok = run(`${name}-generate`, "pnpm", ["exec", "slotform", "generate"], dir);
	for (const [index, command] of (consumer.before ?? []).entries())
		if (ok)
			ok = run(
				`${name}-before-${index + 1}`,
				"pnpm",
				["exec", ...command],
				dir,
			);
	const generated = ok ? fingerprint(dir) : null;
	if (ok && build)
		ok = run(`${name}-build`, "pnpm", ["exec", ...consumer.build], dir);
	if (ok) ok = run(`${name}-types`, "pnpm", ["check-types"], dir);
	return ok ? generated : null;
}

let cli: string | undefined;
if (packed && seen.has("@slotform/cli")) {
	const bootstrap = join(out, "bootstrap");
	mkdirSync(bootstrap, { recursive: true });
	writeFileSync(
		join(bootstrap, "package.json"),
		`${JSON.stringify({ name: "bootstrap", private: true })}\n`,
	);
	writeFileSync(
		join(bootstrap, "pnpm-workspace.yaml"),
		overrides(closureOf(["@slotform/cli"])),
	);
	const cliTarball = join(
		tarballs,
		tarballName("@slotform/cli", releaseVersion),
	);
	if (run("bootstrap", "pnpm", ["add", "-D", cliTarball], bootstrap))
		cli = join(bootstrap, "node_modules/.bin/slotform");
}

let externalPlugin:
	| { tarball: string; requires: SlotformPackage[] }
	| undefined;
function external(): typeof externalPlugin {
	if (externalPlugin !== undefined || cli === undefined) return externalPlugin;
	const dir = join(out, "external", EXTERNAL.name);
	if (
		!run(
			"external-init",
			cli,
			[
				"plugin",
				"init",
				EXTERNAL.name,
				"--package",
				EXTERNAL.package,
				"--dir",
				dir,
			],
			out,
		)
	)
		return undefined;
	const manifest = JSON.parse(
		readFileSync(join(dir, "package.json"), "utf8"),
	) as Manifest;
	writeFileSync(
		join(dir, "pnpm-workspace.yaml"),
		overrides(closureOf(slotformDependencies(manifest))),
	);
	if (!run("external-install", "pnpm", ["install"], dir)) return undefined;
	if (!run("external-types", "pnpm", ["check-types"], dir)) return undefined;
	if (
		!run(
			"external-pack",
			"pnpm",
			["pack", "--pack-destination", join(out, "external")],
			dir,
		)
	)
		return undefined;
	const tarball = join(out, "external", tarballName(EXTERNAL.package, "0.0.0"));
	const listing = spawnSync("tar", ["-tzf", tarball], { encoding: "utf8" });
	if (!listing.stdout.includes(`package/guide/${EXTERNAL.name}.md`))
		fail(`the external plugin's tarball ships no guide/${EXTERNAL.name}.md`);
	externalPlugin = { tarball, requires: slotformEdges(manifest) };
	return externalPlugin;
}

const consumersDir = join(out, "consumers");
for (const consumer of consumers) {
	if (!packed || cli === undefined) continue;
	console.log(`\nConsumer ${consumer.name}: ${consumer.plugins}`);
	const dir = join(consumersDir, consumer.name);
	mkdirSync(dir, { recursive: true });
	const plugin = consumer.external ? external() : undefined;
	if (consumer.external && plugin === undefined) {
		fail(`${consumer.name}: the external plugin did not pack`);
		continue;
	}
	const expected = expectedClosure(consumer, plugin?.requires ?? []);
	writeFileSync(
		join(dir, "pnpm-workspace.yaml"),
		overrides(
			expected,
			plugin ? { [EXTERNAL.package]: `file:${plugin.tarball}` } : {},
		),
	);
	const name = `consumer-${consumer.name}`;
	let ok = run(
		`${name}-init`,
		cli,
		["init", ".", "--plugins", consumer.plugins],
		dir,
	);
	for (const [path, edits] of ok ? Object.entries(consumer.edits ?? {}) : []) {
		const file = join(dir, path);
		let text = readFileSync(file, "utf8");
		for (const [from, to] of Object.entries(edits)) {
			if (!text.includes(from)) {
				fail(`${consumer.name}: ${path} has no ${from} to change`);
				ok = false;
			}
			text = text.replaceAll(from, to);
		}
		writeFileSync(file, text);
	}
	if (ok && consumer.database) ok = usePostgresDriver(name, dir);
	for (const [path, content] of Object.entries(consumer.files ?? {})) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), content);
	}
	if (ok && plugin)
		ok = run(
			`${name}-add`,
			"pnpm",
			["exec", "slotform", "add", EXTERNAL.package, "-y"],
			dir,
		);
	const twin = join(consumersDir, `${consumer.name}-linked`);
	let generated: Map<string, string> | null = null;
	if (ok) {
		rmSync(join(dir, "node_modules"), { recursive: true, force: true });
		cpSync(dir, twin, { recursive: true });
		generated = steps(
			consumer,
			dir,
			consumer.name,
			["pnpm", "install", "--frozen-lockfile"],
			true,
		);
		ok = generated !== null;
	}
	if (ok) {
		const guide = readFileSync(join(dir, ".slotform/guide.md"), "utf8");
		if (guide.includes("## Missing pages"))
			fail(`${consumer.name}: .slotform/guide.md lists missing pages`);
		if (
			plugin &&
			!guide.includes(`${EXTERNAL.package}/guide/${EXTERNAL.name}.md`)
		)
			fail(
				`${consumer.name}: .slotform/guide.md does not list the external plugin's page`,
			);
	}
	if (ok) checkInstall(consumer, dir, expected);
	const packedAnswers: Answers = new Map();
	const databases = consumer.database
		? {
				packed: `slotform_release_${process.pid}`,
				linked: `slotform_release_${process.pid}_dev`,
			}
		: null;
	const created: string[] = [];
	for (const database of ok && databases ? Object.values(databases) : [])
		if (await onServer("create", database)) created.push(database);
	const packedEnv = databases ? databaseEnv(databases.packed) : {};
	if (databases && ok)
		ok =
			created.length === 2 &&
			run(
				`${name}-apply`,
				"pnpm",
				["exec", "slotform", "db", "apply"],
				dir,
				packedEnv,
			);
	if (ok)
		ok = await boot(consumer, dir, consumer.name, packedAnswers, packedEnv);
	if (ok && consumer.review) ok = review(consumer, dir);
	if (ok && generated !== null) {
		const linked = steps(
			consumer,
			twin,
			`${consumer.name}-linked`,
			[cli, "link", ROOT],
			false,
		);
		ok = linked !== null;
		if (linked !== null) compare(consumer, generated, linked);
		if (ok)
			ok = await devStart(
				consumer,
				twin,
				packedAnswers,
				databases ? databaseEnv(databases.linked) : {},
			);
	}
	for (const database of created)
		if (!(await onServer("drop", database))) ok = false;
	if (ok) ran.push(consumer.name);
	if (!values.keep)
		for (const path of [dir, twin])
			rmSync(join(path, "node_modules"), { recursive: true, force: true });
}

const exercised = new Set(
	CONSUMERS.filter((c) => ran.includes(c.name)).flatMap((c) =>
		c.plugins.split(","),
	),
);
const uncovered = [...seen.keys()].filter((name) => {
	const plugin = PLUGIN_NAMES.find((p) => pluginPackage(p) === name);
	return plugin !== undefined && !exercised.has(plugin);
});

console.log("\nTarballs");
for (const row of rows) console.log(`  ${row}`);

if (!only) {
	for (const name of uncovered) fail(`${name} ran in no consumer`);
	run("publish-dry-run", "pnpm", [
		"-r",
		...publicDirs,
		"publish",
		"--dry-run",
		"--no-git-checks",
	]);
}

console.log(`\nConsumers that passed: ${ran.join(", ") || "none"}`);
if (skipped.length > 0)
	console.log(
		`Consumers skipped, as asked: ${skipped.map((c) => c.name).join(", ")}`,
	);
console.log(`Logs and tarballs: ${out}`);
if (failures.length > 0) {
	console.error(`\n${failures.length} failure(s)`);
	process.exit(1);
}
if (only) {
	console.log(
		`Partial run (${only.join(", ")}): it diagnoses, and certifies no release. Not exercised: ${uncovered.join(", ") || "none"}.`,
	);
	process.exit(0);
}
console.log(
	skipped.length > 0
		? `Release check passed without ${skipped.map((c) => c.name).join(", ")}.`
		: "Release check passed.",
);
