import { randomUUID } from "node:crypto";
import {
	copyFileSync,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	renameSync,
	rmSync,
	statSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join, relative, resolve, sep } from "node:path";
import { valid } from "semver";
import { parseAllDocuments } from "yaml";
import { z } from "zod";
import { assertSettled } from "./change.ts";
import { runChild } from "./child.ts";
import { SlotformError } from "./errors.ts";
import { leaves } from "./inside-project.ts";
import { LOCKFILE, pnpmInstall } from "./install.ts";
import { consumers } from "./link-install.ts";
import { installedRoot } from "./package-info.ts";

function sources(root: string, stage: string, env: NodeJS.ProcessEnv) {
	const git = runChild(
		"git",
		["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
		{ cwd: root, env, stdio: "pipe", maxBuffer: 32 * 1024 * 1024 },
	);
	if (!git.ok)
		throw new SlotformError(
			"A linked release needs a Git working tree to select build inputs.",
			"LINK_FAILED",
		);
	for (const file of git.stdout.split("\0")) {
		if (
			!file ||
			file
				.split(sep)
				.some((part) => ["node_modules", ".slotform", ".git"].includes(part))
		)
			continue;
		const source = join(root, file);
		if (!existsSync(source)) continue;
		if (
			!statSync(source).isFile() ||
			leaves(relative(root, realpathSync(source)))
		)
			throw new SlotformError(
				`Release input ${file} must be a file inside this workspace.`,
				"RELEASE_CONFLICT",
			);
		const path = join(stage, file);
		mkdirSync(dirname(path), { recursive: true });
		copyFileSync(source, path);
	}
}

export function linkedRelease(
	root: string,
	argv: string[],
	env: NodeJS.ProcessEnv,
) {
	const cwd = process.cwd();
	assertSettled(cwd);
	const lock = join(root, LOCKFILE);
	const { names } = consumers(root, env);
	if (!existsSync(lock))
		throw new SlotformError(
			`No release lockfile. Install published versions of ${names.join(", ")} and lock them before building. The development checkout cannot supply production dependencies.`,
			"RELEASE_CONFLICT",
		);
	const lockSchema = z
		.object({
			packages: z
				.record(
					z.string(),
					z.object({
						resolution: z
							.object({ integrity: z.string().optional() })
							.optional(),
					}),
				)
				.optional(),
		})
		.nullable();
	const locked = new Set<string>();
	for (const doc of parseAllDocuments(readFileSync(lock, "utf8"))) {
		if (doc.errors.length)
			throw new SlotformError(
				`Invalid ${LOCKFILE}: ${doc.errors[0]?.message}`,
				"RELEASE_CONFLICT",
			);
		const entries = lockSchema.parse(doc.toJS())?.packages;
		for (const [key, pkg] of Object.entries(entries ?? {})) {
			if (!key.startsWith("@slotform/")) continue;
			const split = key.indexOf("@", 1);
			if (
				split < 0 ||
				!valid(key.slice(split + 1)) ||
				!pkg.resolution?.integrity
			)
				throw new SlotformError(
					`Release requires published Slotform packages. Unpinned dependency in ${LOCKFILE}: ${key}`,
					"RELEASE_CONFLICT",
				);
			locked.add(key.slice(0, split));
		}
	}
	const missing = names.filter((name) => !locked.has(name));
	if (missing.length)
		throw new SlotformError(
			`Missing release pins in ${LOCKFILE}: ${missing.join(", ")}`,
			"RELEASE_CONFLICT",
		);
	const stage = mkdtempSync(join(realpathSync(tmpdir()), "slotform-release-"));
	try {
		sources(root, stage, env);
		const dir = join(stage, relative(root, cwd));
		const args = argv.map((arg, i) => {
			if (argv[i - 1] !== "--config" && !arg.startsWith("--config="))
				return arg;
			const prefix = argv[i - 1] === "--config" ? "" : "--config=";
			const config = relative(root, resolve(cwd, arg.slice(prefix.length)));
			if (leaves(config))
				throw new SlotformError(
					"The release config must be in the workspace.",
					"RELEASE_CONFLICT",
				);
			return prefix + join(stage, config);
		});
		const clean: NodeJS.ProcessEnv = {
			...env,
			PATH: env.PATH?.split(delimiter)
				.filter((path) => !path.split(sep).includes("node_modules"))
				.join(delimiter),
		};
		delete clean.NODE_PATH;
		clean.INIT_CWD = dir;
		clean.PWD = dir;
		delete clean.npm_package_json;
		pnpmInstall(stage, ["--frozen-lockfile"], clean);
		const cli = installedRoot("@slotform/cli", dir);
		if (!cli || leaves(relative(stage, cli)))
			throw new SlotformError(
				"No locked release CLI in the application.",
				"RELEASE_CONFLICT",
			);
		const run = runChild(
			process.execPath,
			[join(cli, "dist/cli.js"), ...args],
			{
				cwd: dir,
				env: {
					...clean,
					PATH: [
						join(dir, "node_modules/.bin"),
						join(stage, "node_modules/.bin"),
						clean.PATH,
					].join(delimiter),
				},
				stdio: "inherit",
			},
		);
		if (!run.ok)
			throw new SlotformError(
				`Locked release failed (${run.ending}). Check the application against its pinned Slotform release.`,
				"RELEASE_CONFLICT",
			);
		if (!existsSync(join(dir, "dist"))) return;
		const out = resolve(cwd, "dist");
		const next = `${out}.${randomUUID()}`;
		const previous = `${next}.previous`;
		cpSync(join(dir, "dist"), next, { recursive: true });
		if (existsSync(out)) renameSync(out, previous);
		try {
			renameSync(next, out);
		} catch (error) {
			if (existsSync(previous)) renameSync(previous, out);
			throw error;
		}
		rmSync(previous, { recursive: true, force: true });
	} finally {
		rmSync(stage, { recursive: true, force: true });
	}
}
