import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import { z } from "zod";

// Why the optimizer needs these includes: docs/architecture/plugins/vite.md, "Singletons and the optimizer".

const SOURCE = /^\.\/src\/.+\.(?:[cm]?[jt]sx?)$/;
const SUFFIXES = ["", ".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.js"];
const BUILTINS = new Set(builtinModules);

// The first directory up from `from` that holds `node_modules/<name>`.
function findPackage(name: string, from: string): string | undefined {
	for (let dir = resolve(from); ; dir = dirname(dir)) {
		const found = join(dir, "node_modules", name);
		if (existsSync(join(found, "package.json"))) return realpathSync(found);
		if (dirname(dir) === dir) return undefined;
	}
}

// A malformed `exports` (a string or array shorthand) reads as no subpaths.
const manifestSchema = z.object({
	exports: z.record(z.string(), z.unknown()).optional().catch(undefined),
});

// A subpath's file: a string target, or the `default`/`import` of a condition map.
function targetOf(value: unknown): string | undefined {
	if (typeof value === "string") return value;
	if (value && typeof value === "object") {
		return targetOf(
			Reflect.get(value, "default") ?? Reflect.get(value, "import"),
		);
	}
	return undefined;
}

// The file a relative specifier names: as written, with a suffix, or a `.js`
// spelling of a TypeScript source.
function localFile(from: string, specifier: string): string | undefined {
	const base = resolve(dirname(from), specifier);
	const stem = base.replace(/\.[cm]?js$/, "");
	return [base, stem]
		.flatMap((path) => SUFFIXES.map((suffix) => path + suffix))
		.find((path) => {
			try {
				return statSync(path).isFile();
			} catch (err) {
				if (isAbsent(err)) return false;
				throw err;
			}
		});
}

// A missing path, or a file where a directory should be: the not-found answers.
function isAbsent(err: unknown): boolean {
	const code = err instanceof Error && "code" in err ? err.code : undefined;
	return code === "ENOENT" || code === "ENOTDIR";
}

function read(file: string): string {
	try {
		return readFileSync(file, "utf8");
	} catch (err) {
		if (isAbsent(err)) return "";
		throw err;
	}
}

const COMMENTS = /\/\*[\s\S]*?\*\/|(?<![:"'`\\])\/\/.*$/gm;
const IMPORTS =
	/(?:\b(?:import|export)(?!\s+type\b)[^'"`;]*?\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g;

// The module specifiers a file writes: static and dynamic imports, re-exports.
export function importsOf(source: string): string[] {
	return [...source.replace(COMMENTS, "").matchAll(IMPORTS)].flatMap((match) =>
		match[1] ? [match[1]] : [],
	);
}

function packageOf(specifier: string): string {
	const parts = specifier.split("/");
	return specifier.startsWith("@")
		? parts.slice(0, 2).join("/")
		: (parts[0] ?? "");
}

// A real path under no `node_modules`: a workspace link.
function isLinked(dir: string): boolean {
	return !dir.split(sep).includes("node_modules");
}

// A package's subpath exports.
function exportsOf(dir: string): Record<string, unknown> {
	const manifest = manifestSchema.parse(
		JSON.parse(read(join(dir, "package.json")) || "{}"),
	);
	return manifest.exports ?? {};
}

// The file a package's export names for `specifier`.
function exportOf(dir: string, specifier: string): string | undefined {
	const subpath = `.${specifier.slice(packageOf(specifier).length)}`;
	const target = targetOf(exportsOf(dir)[subpath]);
	return target ? join(dir, target) : undefined;
}

// The `optimizeDeps.include` entries the raw source of each excluded entry (a
// package's `./src/*` exports, or one subpath) reaches. A package that is not
// installed, an import that does not resolve from the importer (an optional
// peer that is absent) and the names in `skip` (the app's singletons, which
// its own scan finds) are left out.
export function excludedImports(
	excluded: readonly string[],
	root: string,
	skip: ReadonlySet<string> = new Set(),
): string[] {
	const found = new Set<string>();
	const isExcluded = (specifier: string): boolean =>
		excluded.some((e) => specifier === e || specifier.startsWith(`${e}/`));
	for (const entry of excluded) {
		const name = packageOf(entry);
		const dir = findPackage(name, root);
		if (!dir) continue;
		const whole = entry === name;
		// Vite serves this package's files raw, so its imports are walked, not included.
		const follows = (pkg: string, pkgDir: string): boolean =>
			(whole && pkg === name) || isLinked(pkgDir);
		const walked = new Set<string>();
		// `chain` is the packages the walk passed through before `own`, the
		// package of `file`, whose directory is `at`.
		const visit = (
			file: string,
			chain: readonly string[],
			own: string,
			at: string,
		): void => {
			const key = [...chain, own, file].join("\0");
			if (walked.has(key)) return;
			walked.add(key);
			for (const specifier of importsOf(read(file))) {
				if (specifier.startsWith(".")) {
					const local = localFile(file, specifier);
					if (local) visit(local, chain, own, at);
					continue;
				}
				if (specifier.startsWith("node:") || BUILTINS.has(specifier)) continue;
				// A `virtual:` module is served by a Vite plugin: no file to read.
				if (specifier.startsWith("virtual:")) continue;
				const owner = packageOf(specifier);
				if (owner !== own && (isExcluded(specifier) || skip.has(owner)))
					continue;
				const ownerDir = owner === own ? at : findPackage(owner, at);
				if (!ownerDir) continue;
				// A subpath of its own package is named from the same chain.
				const next = owner === own ? chain : [...chain, own];
				if (follows(owner, ownerDir)) {
					const target = exportOf(ownerDir, specifier);
					// A package already on the chain (a cycle) is walked from where
					// it stands there, so the chain never grows past it.
					const cycle = next.indexOf(owner);
					const into = cycle === -1 ? next : next.slice(0, cycle);
					if (target) visit(target, into, owner, ownerDir);
				} else if (!isExcluded(specifier)) {
					found.add([...next, specifier].join(" > "));
				}
			}
		};
		const seeds = whole
			? Object.values(exportsOf(dir))
					.map(targetOf)
					.flatMap((target) =>
						target && SOURCE.test(target) ? [join(dir, target)] : [],
					)
			: [exportOf(dir, entry)];
		for (const seed of seeds) if (seed) visit(seed, [], name, dir);
	}
	return [...found].sort();
}

// Adds `excludedImports` of the config's `optimizeDeps.exclude` to
// `optimizeDeps.include`, so the optimizer bundles them at start.
export function excludedImportsPlugin(): Plugin {
	return {
		name: "slotform:excluded-imports",
		config: (config) => {
			const exclude = config.optimizeDeps?.exclude ?? [];
			if (exclude.length === 0) return undefined;
			const include = excludedImports(
				exclude,
				config.root ?? process.cwd(),
				new Set(config.resolve?.dedupe ?? []),
			);
			return include.length > 0 ? { optimizeDeps: { include } } : undefined;
		},
	};
}
