import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
	packPackages,
	publicFilters,
	publicPackages,
} from "./public-packages.ts";

const ALLOWED_VERSION_CHANGES = [
	/^(packages|plugins)\/[^/]+\/(package\.json|CHANGELOG\.md)$/,
	/^\.changeset\/[^/]+\.md$/,
	/^pnpm-lock\.yaml$/,
];

export function version(root: string): string {
	const versions = new Set(publicPackages(root).map((p) => p.version));
	const [only] = versions;
	if (versions.size !== 1 || only === undefined)
		throw new Error(`the public packages are at ${[...versions].join(", ")}`);
	return only;
}

export function prepareRelease(root: string) {
	const options = { cwd: root, stdio: "inherit" } as const;
	execFileSync("pnpm", ["install", "--frozen-lockfile"], options);
	const status = () =>
		execFileSync("git", ["status", "--porcelain", "-uall", "-z"], {
			cwd: root,
			encoding: "utf8",
		});
	if (status() !== "") throw new Error("the install left a dirty tree");
	const current = version(root);
	const pending = readdirSync(join(root, ".changeset")).some(
		(file) => file.endsWith(".md") && file !== "README.md",
	);
	if (!pending) return { at: current, pending };

	execFileSync("pnpm", ["changeset", "version"], options);
	const changed = status()
		.split("\0")
		.filter(Boolean)
		.map((line) => line.slice(3));
	const unexpected = changed.filter(
		(path) => !ALLOWED_VERSION_CHANGES.some((rule) => rule.test(path)),
	);
	if (unexpected.length > 0)
		throw new Error(
			`changeset version changed files a version commit never holds: ${unexpected.join(", ")}`,
		);
	const at = version(root);
	if (current.startsWith("0.") && !at.startsWith("0."))
		throw new Error(
			"on 0.x a breaking change bumps the minor, not the major (README.md#the-version-rule)",
		);
	if (at === current)
		throw new Error(`pending changesets left the public version at ${current}`);
	execFileSync("git", ["add", "-A", "--", ...changed], options);
	return { at, pending };
}

export function proveRelease(root: string, at: string, out: string): void {
	const options = { cwd: root, stdio: "inherit" } as const;
	const tree = () =>
		execFileSync("git", ["write-tree"], { cwd: root, encoding: "utf8" });
	const candidate = tree();
	console.log(`Proving v${at}`);
	execFileSync("pnpm", ["turbo", "run", "build"], options);
	execFileSync("pnpm", ["check"], options);
	packPackages(root, at, out);
	console.log("Checking npm publication (dry run)");
	execFileSync(
		"pnpm",
		[
			"-r",
			...publicFilters(publicPackages(root)),
			"publish",
			"--dry-run",
			"--no-git-checks",
		],
		options,
	);
	const dirty = execFileSync(
		"git",
		["ls-files", "--modified", "--deleted", "--others", "--exclude-standard"],
		{ cwd: root, encoding: "utf8" },
	);
	if (tree() !== candidate || dirty !== "")
		throw new Error(
			`the proof changed files: the revision is not what was proven\n${dirty}`,
		);
	console.log(`Release check passed. Tarballs: ${join(out, "tarballs")}`);
}
