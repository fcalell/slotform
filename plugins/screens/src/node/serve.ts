import { spawnSync } from "node:child_process";
import { once } from "node:events";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GENERATED_DIR } from "@slotform/cli";
import { completedGeneration } from "@slotform/cli/outputs";
import { FIXTURE_PREFIX } from "../serve/controls.ts";
import type {
	ServeEnv,
	ServeLeftover,
	ServeRun,
	ServeStep,
	ServeTarget,
} from "../types.ts";
import { nodeWatchArgs, startServer } from "./serve-process.ts";

const SEED_FILE = "src/app/seed.ts";
const INTERRUPTED = new Error("slotform screens serve: interrupted");

interface ServeInputs {
	cwd: string;
	env: NodeJS.ProcessEnv;
	flags: Record<string, unknown>;
	steps: ServeStep[];
	envs: ServeEnv[];
	controls: string[];
	targets: ServeTarget[];
	rpc: string | null;
	vite: string | null;
}

function freePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = createServer();
		server.once("error", reject);
		server.listen(0, "127.0.0.1", () => {
			const address = server.address();
			server.close(() =>
				address && typeof address === "object"
					? resolve(address.port)
					: reject(new Error("the server has no TCP address")),
			);
		});
	});
}

function buildClient(
	serve: ServeRun,
	vite: string,
	env: NodeJS.ProcessEnv,
	script: string | null,
): void {
	const built = spawnSync(
		process.execPath,
		[
			vite,
			"build",
			"--config",
			`${GENERATED_DIR}/vite.config.ts`,
			"--outDir",
			serve.client as string,
			"--emptyOutDir",
		],
		{ cwd: serve.cwd, encoding: "utf8", env },
	);
	if (built.status !== 0)
		throw new Error(
			`the web client did not build:\n${(built.stderr || built.stdout).trim()}`,
		);
	if (script === null) return;
	const page = join(serve.client as string, "index.html");
	writeFileSync(
		page,
		readFileSync(page, "utf8").replace(
			"<head>",
			() => `<head><script src=${JSON.stringify(script)}></script>`,
		),
	);
}

async function watchClient(
	serve: ServeRun,
	vite: string,
	port: number,
	target: string,
	env: NodeJS.ProcessEnv,
	script: string | null,
): Promise<() => Promise<void>> {
	const config = join(GENERATED_DIR, `serve-${port}.vite.config.mjs`);
	const file = join(serve.cwd, config);
	const listen = { port, strictPort: true, host: "127.0.0.1" };
	const first =
		script === null
			? []
			: [{ tag: "script", attrs: { src: script }, injectTo: "head-prepend" }];
	writeFileSync(
		file,
		[
			'import { mergeConfig } from "vite";',
			'import base from "./vite.config.ts";',
			`const target = ${JSON.stringify(target)};`,
			`const paths = [...Object.entries(base.server?.proxy ?? {}), [${JSON.stringify(FIXTURE_PREFIX)}, {}]];`,
			"const proxy = Object.fromEntries(paths.map(([path, entry]) => [path, { ...entry, target }]));",
			`const first = { name: "slotform:serve-script", transformIndexHtml: () => ${JSON.stringify(first)} };`,
			`export default mergeConfig(base, { plugins: [first], server: { ...${JSON.stringify(listen)}, proxy } });`,
			"",
		].join("\n"),
	);
	try {
		const stop = await startServer(
			serve,
			"vite",
			process.execPath,
			[vite, "dev", "--config", config],
			env,
			port,
		);
		return async () => {
			await stop();
			rmSync(file, { force: true });
		};
	} catch (error) {
		rmSync(file, { force: true });
		throw error;
	}
}

const scriptOf = ({ script }: ServeInputs["flags"]): string | null =>
	typeof script === "string" ? script : null;

async function startSeeded(
	run: ServeRun,
	inputs: ServeInputs,
	build: string | null,
	leftovers: ServeLeftover[],
): Promise<() => Promise<void>> {
	completedGeneration(run.cwd);
	const { flags, steps, envs, targets } = inputs;
	if (build) buildClient(run, build, inputs.env, scriptOf(flags));
	for (const env of envs) Object.assign(run.env, env({ url: run.url }));
	for (const step of steps) {
		const left = await step.run(run);
		if (left) leftovers.push(left);
	}
	if (typeof flags.entry === "string")
		return startServer(
			run,
			"server",
			process.execPath,
			[...nodeWatchArgs(run), flags.entry],
			inputs.env,
		);
	const target = targets[0];
	if (!target) throw new Error("no deploy target in the config to serve");
	return target.start(run);
}

async function seed(run: ServeRun, rpc: string | null): Promise<void> {
	const seedFile = join(run.cwd, SEED_FILE);
	if (!existsSync(seedFile)) return;
	const { default: fill }: { default: unknown } = await import(
		pathToFileURL(seedFile).href
	);
	if (typeof fill !== "function")
		throw new Error(`${SEED_FILE} must export default defineServeSeed(...)`);
	if (rpc === null)
		throw new Error(
			`${SEED_FILE} seeds through the app's API, and the app has no api plugin`,
		);
	await fill(await seedContext(run, rpc, run.dir));
}

async function seedContext(serve: ServeRun, rpc: string, dir: string) {
	const link = `${FIXTURE_PREFIX}/link`;
	const answer = await fetch(`${serve.url}${link}`, { redirect: "manual" });
	if (answer.status !== 404 && answer.status !== 302)
		throw new Error(`${link} answered ${answer.status}`);
	const cookie = answer.headers
		.getSetCookie()
		.map((line) => line.split(";")[0])
		.join("; ");
	const { createClient } = await import("@slotform/api/client");
	const { SCHEMA } = (await import(
		pathToFileURL(join(dir, GENERATED_DIR, "schema.ts")).href
	)) as { SCHEMA: Parameters<typeof createClient>[0]["schema"] };
	return {
		client: createClient({
			schema: SCHEMA,
			url: `${serve.url}${rpc}`,
			headers: { cookie, origin: serve.url },
		}),
		url: serve.url,
		dir,
		async fx(path: string) {
			const reply = await fetch(`${serve.url}${path}`);
			if (!reply.ok) throw new Error(`${path} answered ${reply.status}`);
			return reply.text();
		},
	};
}

export async function serve(inputs: ServeInputs): Promise<void> {
	const { cwd, flags, controls, rpc, vite } = inputs;
	const watch = flags.watch === true;
	const server =
		typeof flags.server === "string" ? new URL(flags.server).origin : null;
	if (server && !watch)
		throw new Error("slotform screens serve --server needs --watch");
	const dev = watch ? vite : null;
	const build = watch ? null : vite;
	if (watch && !dev)
		throw new Error("slotform screens serve --watch needs the vite plugin");
	const dir = mkdtempSync(join(tmpdir(), "slotform-serve-"));
	const state = join(dir, "state");
	mkdirSync(state);
	const stops: Array<() => Promise<void>> = [];
	const leftovers: ServeLeftover[] = [];
	let cleaning: Promise<void> | undefined;
	const cleanup = () =>
		(cleaning ??= (async () => {
			await Promise.all(stops.map((stop) => stop()));
			if (flags.keep === true) {
				const kept = [dir, ...leftovers.map((left) => left.label)];
				console.log(`slotform screens serve: kept ${kept.join(" and ")}`);
				return;
			}
			for (const left of leftovers.reverse()) await left.remove();
			rmSync(dir, { recursive: true, force: true });
		})());

	const ending = new AbortController();
	const ended = once(ending.signal, "abort");
	for (const signal of ["SIGINT", "SIGTERM"] as const)
		process.on(signal, () => ending.abort(INTERRUPTED));

	try {
		const open = typeof flags.port === "number" ? flags.port : await freePort();
		const port = watch ? await freePort() : open;
		const url = `http://localhost:${open}`;
		const run: ServeRun = {
			cwd,
			dir,
			state,
			client: build ? join(dir, "client") : null,
			port,
			url,
			entry: typeof flags.entry === "string",
			env: {
				SLOTFORM_SERVE_DIR: dir,
				SLOTFORM_SERVE_PORT: String(port),
				SLOTFORM_SERVE_URL: url,
			},
			controls,
			watch,
			ending,
		};
		if (!server) stops.push(await startSeeded(run, inputs, build, leftovers));
		if (dev)
			stops.push(
				await watchClient(
					run,
					dev,
					open,
					server ?? `http://127.0.0.1:${port}`,
					inputs.env,
					scriptOf(flags),
				),
			);
		if (!server) await seed(run, rpc);

		writeFileSync(
			join(dir, "serve.json"),
			JSON.stringify({ url, pid: process.pid }),
		);
		console.log(`slotform screens serve: ${url}`);
		await ended;
		throw ending.signal.reason;
	} catch (error) {
		if (error !== INTERRUPTED) throw error;
	} finally {
		await cleanup();
	}
}
