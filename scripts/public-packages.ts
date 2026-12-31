import { execFileSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	statSync,
} from "node:fs";
import { join, relative, resolve } from "node:path";
import type { Manifest as PackageManifest } from "../packages/cli/src/lib/manifest.ts";

export interface PublicPackage {
	dir: string;
	name: string;
	version: string;
}

export const ROOT = resolve(import.meta.dirname, "..");

export function publicPackages(root = ROOT): PublicPackage[] {
	return ["packages", "plugins"].flatMap((group) =>
		readdirSync(join(root, group)).flatMap((name) => {
			const dir = `./${group}/${name}`;
			const path = join(root, dir, "package.json");
			if (!existsSync(path)) return [];
			const manifest = JSON.parse(readFileSync(path, "utf8")) as {
				name: string;
				version: string;
				private?: boolean;
			};
			return manifest.private
				? []
				: [{ dir, name: manifest.name, version: manifest.version }];
		}),
	);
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

export function walk(dir: string): string[] {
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

function staleDist(root: string, shipped: string[]): string[] {
	const tsc = (flag: string) =>
		execFileSync("pnpm", ["exec", "tsc", "-p", "tsconfig.build.json", flag], {
			cwd: root,
			encoding: "utf8",
		});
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

export function tarballName(name: string, version: string): string {
	return `${name.replace("@", "").replace("/", "-")}-${version}.tgz`;
}

export function publicFilters(packages: PublicPackage[]): string[] {
	return packages.flatMap(({ dir }) => ["--filter", dir]);
}

export function packPackages(
	root: string,
	releaseVersion: string,
	out: string,
) {
	if (existsSync(out) && readdirSync(out).length > 0)
		throw new Error(`Choose a new or empty directory for the tarballs: ${out}`);
	const publicList = publicPackages(root);
	const tarballs = join(out, "tarballs");
	mkdirSync(tarballs, { recursive: true });
	console.log("Packing public packages");
	execFileSync(
		"pnpm",
		[
			"-r",
			...publicFilters(publicList),
			"pack",
			"--pack-destination",
			tarballs,
		],
		{ cwd: root, stdio: ["ignore", "pipe", "inherit"] },
	);
	const failures: string[] = [];
	const fail = (message: string) => failures.push(message);
	const unpacked = join(out, "unpacked");
	const seen = new Map<string, Manifest>();
	for (const file of readdirSync(tarballs)
		.filter((f) => f.endsWith(".tgz"))
		.sort()) {
		const dir = join(unpacked, file.replace(/\.tgz$/, ""));
		mkdirSync(dir, { recursive: true });
		execFileSync("tar", ["-xzf", join(tarballs, file), "-C", dir]);
		const pkgDir = join(dir, "package");
		const manifest = JSON.parse(
			readFileSync(join(pkgDir, "package.json"), "utf8"),
		) as Manifest;
		const label = manifest.name;
		if (
			manifest.version !== releaseVersion ||
			file !== tarballName(label, releaseVersion)
		)
			fail(
				`${file} holds ${label}@${manifest.version}, expected ${label}@${releaseVersion}`,
			);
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
		if (files.some((f) => /\.test\./.test(f)))
			fail(`${label} ships a test file`);
		const packageDir = publicList.find((p) => p.name === label)?.dir;
		if (packageDir === undefined) {
			fail(`${label} is packed but is no public package of this workspace`);
			continue;
		}
		const source = join(root, packageDir);
		const dist = files.filter((f) => f.startsWith("dist/"));
		if (dist.length > 0) {
			const stale = staleDist(source, dist);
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
			if (absent.length > 0)
				fail(`${label} does not ship ${absent.join(", ")}`);
		}
		console.log(
			`${label}@${manifest.version}  ${statSync(join(tarballs, file)).size} bytes  ${files.length} files`,
		);
	}
	for (const { name } of publicList)
		if (!seen.has(name)) fail(`${name} is a public package and was not packed`);
	if (failures.length > 0)
		throw new Error(
			`Tarball inspection failed:\n${failures.join("\n")}\nTarballs: ${tarballs}`,
		);
	return seen;
}
