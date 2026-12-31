import { execFileSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { prepareRelease, proveRelease } from "./prepare-release.ts";
import { ROOT } from "./public-packages.ts";

const { values } = parseArgs({ options: { out: { type: "string" } } });
const git = (args: string[]) =>
	execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();
if (git(["status", "--porcelain"]) !== "")
	throw new Error("release:check needs a clean tree. Commit changes first.");
const revision = git(["rev-parse", "HEAD"]);
const clone = mkdtempSync(join(realpathSync(tmpdir()), "slotform-candidate-"));
try {
	console.log(`Rehearsing ${revision}`);
	execFileSync(
		"git",
		["clone", "--no-local", "--no-tags", `--revision=${revision}`, ROOT, clone],
		{ cwd: ROOT, stdio: "inherit" },
	);
	const { at } = prepareRelease(clone);
	const out =
		values.out === undefined
			? mkdtempSync(join(tmpdir(), "slotform-release-check-"))
			: resolve(values.out);
	proveRelease(clone, at, out);
} finally {
	rmSync(clone, { recursive: true, force: true });
}
