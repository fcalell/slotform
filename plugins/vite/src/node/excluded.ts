import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import type { Plugin } from "vite";
import { z } from "zod";

const SOURCE = /^\.\/src\/.+\.(?:[cm]?[jt]sx?)$/;
const SUFFIXES = ["", ".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.js"];
const BUILTINS = new Set(builtinModules);

function findPackage(name: string, from: string): string | undefined {
	for (let dir = resolve(from); ; dir = dirname(dir)) {
		const found = join(dir, "node_modules", name);
		if (existsSync(join(found, "package.json"))) return realpathSync(found);
		if (dirname(dir) === dir) return undefined;
	}
}

const manifestSchema = z.object({
	exports: z.record(z.string(), z.unknown()).optional().catch(undefined),
});

function targetOf(value: unknown): string | undefined {
	if (typeof value === "string") return value;
	if (value && typeof value === "object") {
		return targetOf(
			Reflect.get(value, "default") ?? Reflect.get(value, "import"),
		);
	}
	return undefined;
}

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

function isLinked(dir: string): boolean {
	return !dir.split(sep).includes("node_modules");
}

function exportsOf(dir: string): Record<string, unknown> {
	const manifest = manifestSchema.parse(
		JSON.parse(read(join(dir, "package.json")) || "{}"),
	);
	return manifest.exports ?? {};
}

function exportOf(dir: string, specifier: string): string | undefined {
	const subpath = `.${specifier.slice(packageOf(specifier).length)}`;
	const target = targetOf(exportsOf(dir)[subpath]);
	return target ? join(dir, target) : undefined;
}

export function excludedImports(
	excluded: readonly string[],
	root: string,
	deduped: ReadonlySet<string> = new Set(),
): string[] {
	const found = new Set<string>();
	const isExcluded = (specifier: string): boolean =>
		excluded.some((e) => specifier === e || specifier.startsWith(`${e}/`));
	for (const entry of excluded) {
		const name = packageOf(entry);
		const dir = findPackage(name, root);
		if (!dir) continue;
		const whole = entry === name;
		const follows = (pkg: string, pkgDir: string): boolean =>
			(whole && pkg === name) || isLinked(pkgDir);
		const walked = new Set<string>();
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
				if (specifier.startsWith("virtual:")) continue;
				const owner = packageOf(specifier);
				if (owner !== own && isExcluded(specifier)) continue;
				if (owner !== own && deduped.has(owner)) {
					if (findPackage(owner, root)) found.add(specifier);
					continue;
				}
				const ownerDir = owner === own ? at : findPackage(owner, at);
				if (!ownerDir) continue;
				const next = owner === own ? chain : [...chain, own];
				if (follows(owner, ownerDir)) {
					const target = exportOf(ownerDir, specifier);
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
