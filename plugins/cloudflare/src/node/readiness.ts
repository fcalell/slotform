import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GENERATED_DIR } from "@slotform/cli";

interface StartedWorker {
	ready: Promise<void>;
	fetch(input: string): Promise<Response>;
	dispose(): Promise<void>;
}

interface Wrangler {
	unstable_readConfig(args: { config: string }): {
		compatibility_date?: string;
		compatibility_flags?: string[];
	};
	unstable_startWorker(input: {
		config: string;
		entrypoint: string;
		build: { bundle: false };
		dev: {
			server: { hostname: string; port: number };
			inspector: false;
			watch: false;
			persist: string;
			logLevel: "error";
		};
	}): Promise<StartedWorker>;
}

function build(
	cwd: string,
	entry: string,
	config: string,
	tsconfig: string,
	outdir: string,
	env: NodeJS.ProcessEnv,
): void {
	const result = spawnSync(
		"npx",
		[
			"wrangler",
			"deploy",
			"--dry-run",
			"--outdir",
			outdir,
			"--config",
			join(cwd, config),
			"--tsconfig",
			join(cwd, tsconfig),
			entry,
		],
		{ cwd, env, stdio: "pipe", encoding: "utf8" },
	);
	if (result.error) throw result.error;
	if (result.status !== 0) {
		throw new Error(
			`the worker could not be built:\n${`${result.stdout}${result.stderr}`.trim()}`,
		);
	}
}

export async function builtWorkerReadiness(input: {
	cwd: string;
	config: string;
	tsconfig: string;
	env: NodeJS.ProcessEnv;
}): Promise<readonly string[]> {
	const dir = mkdtempSync(join(tmpdir(), "slotform-readiness-"));
	try {
		const entry = join(dir, "readiness.ts");
		const worker = join(input.cwd, GENERATED_DIR, "worker.ts");
		writeFileSync(
			entry,
			`import worker from ${JSON.stringify(worker)};\nexport default { fetch: () => Response.json(worker.readiness()) };\n`,
		);
		const outdir = join(dir, "built");
		build(input.cwd, entry, input.config, input.tsconfig, outdir, input.env);
		const require = createRequire(join(input.cwd, "package.json"));
		const wrangler = (await import(
			pathToFileURL(require.resolve("wrangler")).href
		)) as Wrangler;
		const app = wrangler.unstable_readConfig({
			config: join(input.cwd, input.config),
		});
		const config = join(dir, "wrangler.json");
		writeFileSync(
			config,
			JSON.stringify({
				name: "slotform-readiness",
				compatibility_date: app.compatibility_date,
				compatibility_flags: app.compatibility_flags ?? [],
			}),
		);
		const started = await wrangler.unstable_startWorker({
			config,
			entrypoint: join(outdir, "readiness.js"),
			build: { bundle: false },
			dev: {
				server: { hostname: "127.0.0.1", port: 0 },
				inspector: false,
				watch: false,
				persist: join(dir, "state"),
				logLevel: "error",
			},
		});
		try {
			await started.ready;
			const response = await started.fetch("http://readiness/");
			if (!response.ok) {
				throw new Error(
					`the built worker could not report its readiness (${response.status}): ${await response.text()}`,
				);
			}
			return (await response.json()) as string[];
		} finally {
			await started.dispose();
		}
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
}
