import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";
import {
	SOURCE_DIGEST,
	sourceDigest,
} from "../packages/cli/src/lib/source-digest.ts";

rmSync("dist", { recursive: true, force: true });
const result = spawnSync("tsc", ["-p", "tsconfig.build.json"], {
	stdio: "inherit",
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
writeFileSync(SOURCE_DIGEST, `${sourceDigest(process.cwd())}\n`);
