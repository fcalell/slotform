import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import { bundleServer } from "./bundle.ts";

export async function builtServerReadiness(input: {
	cwd: string;
	env: NodeJS.ProcessEnv;
}): Promise<readonly string[]> {
	const dir = mkdtempSync(join(tmpdir(), "slotform-readiness-"));
	try {
		const entry = join(
			input.cwd,
			GENERATED_DIR,
			`readiness-${dir.slice(-6)}.ts`,
		);
		writeFileSync(
			entry,
			`import { writeFileSync } from "node:fs";\nimport worker from "./worker.ts";\nwriteFileSync(process.argv[2], JSON.stringify(worker.readiness()));\n`,
		);
		try {
			await bundleServer({
				cwd: input.cwd,
				entry,
				outDir: join(dir, "built"),
				copies: [],
				hostPackages: [],
			});
		} finally {
			rmSync(entry, { force: true });
		}
		const env = { ...input.env };
		delete env.SLOTFORM_DEV;
		const run = spawnSync(
			process.execPath,
			[join(dir, "built", "server.mjs"), join(dir, "readiness.json")],
			{
				cwd: input.cwd,
				env,
				stdio: "pipe",
				encoding: "utf8",
			},
		);
		if (run.error) throw run.error;
		if (run.status !== 0)
			throw new Error(
				`the built server could not report its readiness:\n${`${run.stdout}${run.stderr}`.trim()}`,
			);
		return JSON.parse(
			readFileSync(join(dir, "readiness.json"), "utf8"),
		) as string[];
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}
