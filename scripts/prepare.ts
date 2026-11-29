import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";

const packing = ["pack", "publish"].includes(process.env.npm_command ?? "");
if (packing && existsSync("dist")) process.exit(0);

const result = spawnSync("pnpm", ["build"], { stdio: "inherit" });
process.exit(result.status ?? 1);
