import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import {
	prepareRelease,
	proofOptions,
	proveRelease,
} from "./prepare-release.ts";
import { ROOT } from "./public-packages.ts";

const { values } = parseArgs({ options: proofOptions });
if (values.only !== undefined || values["no-build"]) {
	execFileSync(
		process.execPath,
		["scripts/prove.ts", ...process.argv.slice(2)],
		{ cwd: ROOT, stdio: "inherit" },
	);
} else {
	const git = (args: string[]) =>
		execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
	if (git(["status", "--porcelain"]) !== "")
		throw new Error(
			"release:check needs a clean tree. Commit changes first or use --only for local diagnostics.",
		);
	const revision = git(["rev-parse", "HEAD"]);
	const clone = mkdtempSync(join(tmpdir(), "slotform-candidate-"));
	try {
		console.log(`Rehearsing ${revision}`);
		execFileSync(
			"git",
			[
				"clone",
				"--no-local",
				"--no-tags",
				`--revision=${revision}`,
				ROOT,
				clone,
			],
			{ cwd: ROOT, stdio: "inherit" },
		);
		const { at } = prepareRelease(clone);
		const args: string[] = [];
		if (values.out !== undefined) args.push("--out", resolve(values.out));
		if (values.keep) args.push("--keep");
		if (values["skip-postgres"]) args.push("--skip-postgres");
		proveRelease(clone, at, args);
	} finally {
		rmSync(clone, { recursive: true, force: true });
	}
}
