import { createHash } from "node:crypto";
import {
	cpSync,
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import type { Plugin } from "esbuild";
import { z } from "zod";
import { isListedModule } from "../listed.ts";
import type { BootCopy } from "../types.ts";

interface BundleOptions {
	cwd: string;
	entry: string;
	outDir: string;
	copies: readonly BootCopy[];
	hostPackages: readonly string[];
}

export interface Bundled {
	bins: string[];
	host: string[];
	native: Record<string, string>;
}

const PACKAGE_NAME = /^(@[^/]+\/[^/]+|[^@./][^/]*)/;

function findPackage(name: string, from: string): string | undefined {
	for (let dir = from; ; dir = dirname(dir)) {
		const found = join(dir, "node_modules", name);
		if (existsSync(join(found, "package.json"))) return realpathSync(found);
		if (dirname(dir) === dir) return undefined;
	}
}

function isNative(dir: string): boolean {
	return (
		existsSync(join(dir, "binding.gyp")) ||
		existsSync(join(dir, "prebuilds")) ||
		existsSync(join(dir, "build", "Release"))
	);
}

const manifestSchema = z.object({
	version: z.string().optional(),
	dependencies: z.record(z.string(), z.string()).optional(),
	optionalDependencies: z.record(z.string(), z.string()).optional(),
});

const readJson = (file: string) =>
	manifestSchema.parse(JSON.parse(readFileSync(file, "utf8")));

const WEIGHT = new Set([
	"deps",
	"docs",
	"doc",
	"test",
	"tests",
	"benchmark",
	".github",
]);

function copyPackage(from: string, to: string): void {
	cpSync(from, to, {
		recursive: true,
		filter: (path) => {
			const inside = relative(from, path).split(/[\\/]/);
			const top = inside[0] ?? "";
			if (inside.length === 1 && top !== "") {
				if (WEIGHT.has(top)) return false;
				if (top === "src" && statSync(path).isDirectory()) {
					return !readdirSync(path).some((file) =>
						/\.(c|cc|cpp|h|hpp)$/.test(file),
					);
				}
			}
			return top !== "node_modules";
		},
	});
}

function keepNative(
	name: string,
	dir: string,
	outDir: string,
	kept: Record<string, string>,
	hostPackages: ReadonlySet<string>,
): void {
	if (name in kept || hostPackages.has(name)) return;
	const manifest = readJson(join(dir, "package.json"));
	kept[name] = manifest.version ?? "";
	copyPackage(dir, join(outDir, "node_modules", name));
	for (const needed of Object.keys({
		...manifest.dependencies,
		...manifest.optionalDependencies,
	})) {
		const found = findPackage(needed, dir);
		if (found) keepNative(needed, found, outDir, kept, hostPackages);
	}
}

const WORKER =
	/(new\s+Worker\(\s*(?:fileURLToPath\(\s*)?)new\s+URL\(\s*(["'])(\.{1,2}\/[^"']+)\2\s*,\s*import\.meta\.url\s*\)/g;
const LOAD_MODULES =
	/\bloadModules\(\s*new\s+URL\(\s*(["'])(\.{1,2}\/[^"']*)\1\s*,\s*import\.meta\.url\s*\)\s*\)/g;
const LOADER: Record<string, "ts" | "tsx" | "js"> = {
	".ts": "ts",
	".mts": "ts",
	".tsx": "tsx",
	".js": "js",
	".mjs": "js",
};

function listedModules(directory: string): string[] {
	return existsSync(directory)
		? readdirSync(directory).filter(isListedModule).sort()
		: [];
}

/** The source with its worker URLs and `loadModules` calls rewritten for the bundle. `worker` maps a worker module's path to the URL the rewritten source names. */
export function rewriteSource(
	source: string,
	file: string,
	worker: (path: string) => string,
): string {
	const dir = dirname(file);
	return source
		.replace(WORKER, (_whole, head, _quote, specifier: string) => {
			return `${head}new URL(${JSON.stringify(worker(resolve(dir, specifier)))}, import.meta.url)`;
		})
		.replace(LOAD_MODULES, (_whole, _quote, specifier: string) => {
			const directory = resolve(dir, specifier);
			const loaders = listedModules(directory).map(
				(name) =>
					`${JSON.stringify(name.replace(/\.m?ts$/, ""))}: () => import(${JSON.stringify(join(directory, name))})`,
			);
			return `(async (all) => Object.fromEntries(await Promise.all(Object.entries(all).map(async ([name, load]) => [name, await load()]))))({ ${loaders.join(", ")} })`;
		});
}

export async function bundleServer(options: BundleOptions): Promise<Bundled> {
	const { outDir } = options;
	const staged = `${outDir}.next`;
	const previous = `${outDir}.previous`;
	rmSync(staged, { recursive: true, force: true });
	mkdirSync(staged, { recursive: true });
	let bundled: Bundled;
	try {
		bundled = await buildInto(options, staged);
	} catch (error) {
		rmSync(staged, { recursive: true, force: true });
		throw error;
	}
	rmSync(previous, { recursive: true, force: true });
	if (existsSync(outDir)) renameSync(outDir, previous);
	renameSync(staged, outDir);
	rmSync(previous, { recursive: true, force: true });
	return bundled;
}

async function buildInto(
	options: BundleOptions,
	outDir: string,
): Promise<Bundled> {
	const { cwd, entry } = options;

	const hostPackages = new Set(options.hostPackages);
	const fromHost = new Set<string>();
	const natives = new Map<string, string>();
	const checked = new Map<string, boolean>();
	const operations = join(cwd, GENERATED_DIR, "operations.ts");

	const workers = new Map<string, string>();
	const workerName = (path: string) => {
		let name = workers.get(path);
		if (!name) {
			const hash = createHash("sha1")
				.update(relative(cwd, path))
				.digest("hex")
				.slice(0, 8);
			name = `${basename(path).replace(/\.[^.]+$/, "")}-${hash}`;
			workers.set(path, name);
		}
		return name;
	};

	const pluginFor = (prefix: string): Plugin => ({
		name: "slotform-node-bundle",
		setup(b) {
			b.onResolve({ filter: /^virtual:slotform-operations$/ }, () => ({
				path: operations,
			}));
			b.onResolve({ filter: /^[^./#]/ }, (args) => {
				if (args.kind === "entry-point" || /^(node:|virtual:)/.test(args.path))
					return undefined;
				const name = PACKAGE_NAME.exec(args.path)?.[1];
				if (!name) return undefined;
				if (hostPackages.has(name)) {
					fromHost.add(name);
					return { path: args.path, external: true };
				}
				if (!checked.has(name)) {
					const dir = findPackage(name, args.resolveDir);
					const native = dir !== undefined && isNative(dir);
					checked.set(name, native);
					if (native && dir) natives.set(name, dir);
				}
				return checked.get(name)
					? { path: args.path, external: true }
					: undefined;
			});
			b.onLoad({ filter: /\.(m?ts|tsx|m?js)$/ }, (args) => {
				if (/[\\/]node_modules[\\/]/.test(args.path)) return undefined;
				const source = readFileSync(args.path, "utf8");
				if (!source.includes("new Worker") && !source.includes("loadModules("))
					return undefined;
				const contents = rewriteSource(
					source,
					args.path,
					(path) => `${prefix}${workerName(path)}.mjs`,
				);
				const extension = /\.[^.]+$/.exec(args.path)?.[0] ?? ".ts";
				return {
					contents,
					loader: LOADER[extension] ?? "ts",
					resolveDir: dirname(args.path),
				};
			});
		},
	});

	let build: typeof import("esbuild").build;
	try {
		({ build } = await import("esbuild"));
	} catch (cause) {
		throw new Error(
			"esbuild is not installed: `slotform build` bundles the Node server with it. Add it to the app's devDependencies (`pnpm add -D esbuild`).",
			{ cause },
		);
	}
	const bundle = (entryPoint: string, outfile: string, prefix: string) =>
		build({
			entryPoints: [entryPoint],
			outfile,
			bundle: true,
			platform: "node",
			format: "esm",
			target: "node24",
			sourcemap: "linked",
			legalComments: "none",
			logLevel: "warning",
			absWorkingDir: cwd,
			banner: {
				js: [
					'import { createRequire as __slotformRequire } from "node:module";',
					'import { fileURLToPath as __slotformFile } from "node:url";',
					'import { dirname as __slotformDir } from "node:path";',
					"const require = __slotformRequire(import.meta.url);",
					"const __filename = __slotformFile(import.meta.url);",
					"const __dirname = __slotformDir(__filename);",
				].join("\n"),
			},
			plugins: [pluginFor(prefix)],
		});

	await bundle(entry, join(outDir, "server.mjs"), "./workers/");
	const bins = listedModules(join(cwd, "src", "bin"));
	for (const name of bins) {
		await bundle(
			join(cwd, "src", "bin", name),
			join(outDir, "bin", name.replace(/\.m?ts$/, ".mjs")),
			"../workers/",
		);
	}
	const built = new Set<string>();
	for (;;) {
		const next = [...workers.entries()].find(([path]) => !built.has(path));
		if (!next) break;
		built.add(next[0]);
		await bundle(next[0], join(outDir, "workers", `${next[1]}.mjs`), "./");
	}

	const native: Record<string, string> = {};
	for (const [name, dir] of natives)
		keepNative(name, dir, outDir, native, hostPackages);

	for (const copy of options.copies) {
		const from = join(cwd, copy.from);
		const to = join(outDir, copy.to);
		if (!existsSync(from)) continue;
		cpSync(from, to, {
			recursive: true,
			filter: (path) =>
				!copy.only ||
				statSync(path).isDirectory() ||
				copy.only(relative(from, path).split("\\").join("/")),
		});
	}
	return {
		bins: bins.map((name) => name.replace(/\.m?ts$/, ".mjs")),
		host: [...fromHost].sort(),
		native,
	};
}
