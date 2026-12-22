import { existsSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { isErrno } from "./errno.ts";

interface PackageInfo {
	root: string;
	version: string | undefined;
	exports: object | undefined;
	peers: Record<string, string>;
}

export function resolveFromApp(pkg: string, dir: string): string {
	return createRequire(join(dir, "package.json")).resolve(pkg);
}

export function installedRoot(pkg: string, dir: string): string | null {
	for (let at = dir; ; at = dirname(at)) {
		const root = join(at, "node_modules", pkg);
		if (existsSync(join(root, "package.json"))) return realpathSync(root);
		if (dirname(at) === at) return null;
	}
}

const cache = new Map<string, PackageInfo>();

export function findPackageInfo(pkg: string, cwd: string): PackageInfo | null {
	const key = `${cwd}\0${pkg}`;
	const cached = cache.get(key);
	if (cached !== undefined) return cached;
	let mainPath: string;
	try {
		mainPath = resolveFromApp(pkg, cwd);
	} catch (error) {
		if (!isErrno(error, "MODULE_NOT_FOUND", "ERR_PACKAGE_PATH_NOT_EXPORTED"))
			throw error;
		return null;
	}
	const info = walkUpToPackageJson(mainPath, pkg);
	if (info) cache.set(key, info);
	return info;
}

function walkUpToPackageJson(
	startPath: string,
	pkg: string,
): PackageInfo | null {
	let dir = dirname(startPath);
	for (let i = 0; i < 15; i++) {
		const parsed = readPackageJson(join(dir, "package.json"));
		if (
			typeof parsed === "object" &&
			parsed !== null &&
			"name" in parsed &&
			parsed.name === pkg
		) {
			const exports =
				"exports" in parsed &&
				typeof parsed.exports === "object" &&
				parsed.exports !== null
					? parsed.exports
					: undefined;
			const version =
				"version" in parsed && typeof parsed.version === "string"
					? parsed.version
					: undefined;
			const peers = Object.fromEntries(
				Object.entries(
					"peerDependencies" in parsed ? (parsed.peerDependencies ?? {}) : {},
				).filter((e): e is [string, string] => typeof e[1] === "string"),
			);
			return { root: dir, version, exports, peers };
		}
		const parent = dirname(dir);
		if (parent === dir) return null;
		dir = parent;
	}
	return null;
}

function readPackageJson(path: string): unknown {
	try {
		return JSON.parse(readFileSync(path, "utf-8"));
	} catch (error) {
		if (isErrno(error, "ENOENT", "ENOTDIR")) return null;
		throw error;
	}
}
