import { spawnSync } from "node:child_process";
import {
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
	PLUGIN_NAMES,
	pluginPackage,
} from "../packages/cli/src/lib/first-party.ts";
import { publicPackages, ROOT } from "./public-packages.ts";

interface Consumer {
	name: string;
	plugins: string;
	build: readonly string[];
}

const CONSUMERS: Consumer[] = [
	{
		name: "web",
		plugins: "cloudflare,db,auth,api,query,vite,react,react-ui,screens",
		build: ["slotform", "build"],
	},
	{
		name: "node",
		plugins: "node,db,auth,api,query,vite,react,react-ui,screens",
		build: ["slotform", "build"],
	},
	{
		name: "native",
		plugins: "expo,db,auth,api,query,cloudflare",
		build: ["expo", "export", "--platform", "android"],
	},
];

const { values } = parseArgs({
	options: {
		out: { type: "string" },
		only: { type: "string" },
		keep: { type: "boolean", default: false },
		"no-build": { type: "boolean", default: false },
	},
});

const only = values.only?.split(",");
const unknown = only?.filter((name) => !CONSUMERS.some((c) => c.name === name));
if (unknown && unknown.length > 0) {
	throw new Error(
		`--only names no consumer: ${unknown.join(", ")} (the consumers: ${CONSUMERS.map((c) => c.name).join(", ")})`,
	);
}

const out = resolve(
	values.out ?? mkdtempSync(join(tmpdir(), "slotform-release-check-")),
);
const tarballs = join(out, "tarballs");
const logs = join(out, "logs");
rmSync(tarballs, { recursive: true, force: true });
mkdirSync(tarballs, { recursive: true });
mkdirSync(logs, { recursive: true });

const failures: string[] = [];
const fail = (message: string): void => {
	failures.push(message);
	console.error(`FAIL ${message}`);
};

function run(
	log: string,
	command: string,
	args: string[],
	cwd: string = ROOT,
): boolean {
	console.log(`$ ${command} ${args.join(" ")}   (${log}.log)`);
	const result = spawnSync(command, args, { cwd, encoding: "utf8" });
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

interface Manifest {
	name: string;
	version: string;
	license?: string;
	repository?: { directory?: string };
	publishConfig?: { access?: string };
	bin?: Record<string, string>;
	exports?: Record<string, unknown>;
}

function walk(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
		entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
	);
}

function targets(value: unknown): string[] {
	if (typeof value === "string") return [value];
	if (value && typeof value === "object")
		return Object.values(value).flatMap(targets);
	return [];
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

rmSync(join(out, "unpacked"), { recursive: true, force: true });
const unpacked = join(out, "unpacked");
const seen: Manifest[] = [];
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
	seen.push(manifest);
	const files = walk(pkgDir).map((f) => f.slice(pkgDir.length + 1));
	const label = manifest.name;

	if (manifest.license !== "MIT") fail(`${label} has no MIT license field`);
	if (!files.includes("LICENSE")) fail(`${label} ships no LICENSE`);
	if (!manifest.repository?.directory)
		fail(`${label} has no repository.directory`);
	if (manifest.publishConfig?.access !== "public")
		fail(`${label} has no publishConfig.access "public"`);
	if (/workspace:/.test(JSON.stringify(manifest)))
		fail(`${label} keeps a workspace: range after pack`);
	if (files.some((f) => /\.test\./.test(f))) fail(`${label} ships a test file`);
	const packageDir = publicList.find((p) => p.name === label)?.dir;
	const dist = files.filter((f) => f.startsWith("dist/"));
	if (packageDir && dist.length > 0) {
		const stale = staleDist(packageDir, dist);
		if (stale.length > 0)
			fail(
				`${label} ships ${stale.length} file(s) under dist/ that no source builds (${stale.slice(0, 5).join(", ")}${stale.length > 5 ? ", ..." : ""}): delete ${packageDir}/dist and rebuild`,
			);
	}
	for (const bin of Object.values(manifest.bin ?? {})) {
		if (!files.includes(bin.replace(/^\.\//, "")))
			fail(`${label} bin ${bin} is not in the tarball`);
	}
	for (const [key, value] of Object.entries(manifest.exports ?? {})) {
		for (const target of targets(value)) {
			const path = target.replace(/^\.\//, "");
			const present = path.includes("*")
				? files.some((f) => matchesPattern(path, f))
				: files.includes(path);
			if (!present) fail(`${label} exports ${key} -> ${target} is missing`);
		}
	}
	rows.push(
		`${label}@${manifest.version}  ${statSync(join(tarballs, file)).size} bytes  ${files.length} files`,
	);
}

function matchesPattern(pattern: string, file: string): boolean {
	const [head = "", tail = ""] = pattern.split("*");
	return file.startsWith(head) && file.endsWith(tail);
}

if (new Set(seen.map((m) => m.version)).size > 1)
	fail("the public packages are not at one version");

const installedPlugins = new Set(
	CONSUMERS.flatMap((consumer) => consumer.plugins.split(",")),
);
for (const { name } of seen) {
	const plugin = PLUGIN_NAMES.find((p) => pluginPackage(p) === name);
	if (plugin && !installedPlugins.has(plugin))
		fail(`${name} is in no consumer`);
}

console.log("\nTarballs");
for (const row of rows) console.log(`  ${row}`);

function copies(lockfile: string): Map<string, number> {
	const text = readFileSync(lockfile, "utf8");
	const snapshots = text.split("\nsnapshots:\n")[1] ?? "";
	const counts = new Map<string, number>();
	for (const line of snapshots.split("\n")) {
		const match = /^ {2}'?(@slotform\/[a-z-]+)@/.exec(line);
		if (match?.[1]) counts.set(match[1], (counts.get(match[1]) ?? 0) + 1);
	}
	return counts;
}

const cli = join(ROOT, "packages/cli/dist/cli.js");
const consumersDir = join(out, "consumers");
for (const consumer of CONSUMERS) {
	if (!packed || (only && !only.includes(consumer.name))) continue;
	console.log(`\nConsumer ${consumer.name}: ${consumer.plugins}`);
	const dir = join(consumersDir, consumer.name);
	rmSync(dir, { recursive: true, force: true });
	mkdirSync(dir, { recursive: true });
	const overrides = seen
		.map(
			(m) =>
				`  "${m.name}": "file:${join(tarballs, `${m.name.replace("@", "").replace("/", "-")}-${m.version}.tgz`)}"`,
		)
		.join("\n");
	writeFileSync(
		join(dir, "pnpm-workspace.yaml"),
		`overrides:\n${overrides}\nblockExoticSubdeps: false\n`,
	);
	const name = `consumer-${consumer.name}`;
	let ok = run(
		`${name}-init`,
		"node",
		[cli, "init", ".", "--plugins", consumer.plugins, "-y", "--force"],
		dir,
	);
	if (ok) {
		rmSync(join(dir, "node_modules"), { recursive: true, force: true });
		ok = run(`${name}-install`, "pnpm", ["install", "--frozen-lockfile"], dir);
	}
	if (ok)
		ok = run(`${name}-generate`, "pnpm", ["exec", "slotform", "generate"], dir);
	if (ok) ok = run(`${name}-build`, "pnpm", ["exec", ...consumer.build], dir);
	if (ok) ok = run(`${name}-types`, "pnpm", ["check-types"], dir);
	if (ok) {
		const counts = copies(join(dir, "pnpm-lock.yaml"));
		const installed = readdirSync(join(dir, "node_modules/@slotform")).sort();
		const du = spawnSync("du", ["-sk", join(dir, "node_modules")], {
			encoding: "utf8",
		});
		const megabytes = Math.round(Number.parseInt(du.stdout, 10) / 1024);
		const packages = readdirSync(join(dir, "node_modules/.pnpm")).length;
		console.log(`  node_modules: ${megabytes} MB, ${packages} packages`);
		for (const [pkg, n] of counts)
			if (n !== 1) fail(`${consumer.name}: ${n} copies of ${pkg}`);
		console.log(
			`  ${installed.length} Slotform packages in node_modules/@slotform, ${counts.size} in the lockfile, ${[...counts.values()].every((n) => n === 1) ? "one copy each" : "MORE THAN ONE COPY"}`,
		);
	}
	if (!values.keep)
		rmSync(join(dir, "node_modules"), { recursive: true, force: true });
}

run("publish-dry-run", "pnpm", [
	"-r",
	"publish",
	"--dry-run",
	"--no-git-checks",
]);

console.log(`\nLogs and tarballs: ${out}`);
if (failures.length > 0) {
	console.error(`\n${failures.length} failure(s)`);
	process.exit(1);
}
console.log("Release check passed.");
