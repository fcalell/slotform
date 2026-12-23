import { watch } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { stripVTControlCharacters } from "node:util";
import { intro } from "@clack/prompts";
import { assertSettled } from "../lib/change.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import {
	createScreenView,
	createStreamView,
	type DevView,
} from "../lib/dev-view.ts";
import { SlotformError } from "../lib/errors.ts";
import { completedGeneration } from "../lib/outputs.ts";
import { type SupervisedProcess, supervise } from "../lib/proc.ts";
import { loadProject } from "../lib/project.ts";
import type { LogContext } from "../lib/slots.ts";
import { filesUnder, watchPath } from "../lib/watch-path.ts";
import type { ProcessSpec, WatcherSpec } from "../specs.ts";
import { generateProject } from "./generate.ts";

interface DevOptions {
	config: string;
	env: NodeJS.ProcessEnv;
}

const WATCH_DEBOUNCE_MS = 300;

const messageOf = (err: unknown): string =>
	err instanceof Error ? err.message : String(err);

function attachWatcher(args: {
	spec: WatcherSpec;
	cwd: string;
	log: LogContext;
	behind: () => boolean;
	regenerate: () => Promise<void>;
}): { close: () => void } {
	const { spec, cwd, log, behind, regenerate } = args;
	const target = resolve(cwd, spec.path);
	let files = filesUnder(target);
	let timer: ReturnType<typeof setTimeout> | undefined;
	const run = async () => {
		try {
			if (spec.onEdit) return await spec.onEdit();
			const now = filesUnder(target);
			if (now === files && !behind()) return;
			files = now;
			await regenerate();
		} catch (err) {
			log.warn(`[${spec.name}] watcher failed: ${messageOf(err)}`);
		}
	};
	return watchPath(target, () => {
		clearTimeout(timer);
		timer = setTimeout(run, WATCH_DEBOUNCE_MS);
	});
}

const SHUTDOWN_GRACE_MS = 3000;

const URL_IN_TEXT = /https?:\/\/[^\s'"<>]+/;

export async function stopAll(
	procs: SupervisedProcess[],
	graceMs = SHUTDOWN_GRACE_MS,
): Promise<void> {
	for (const p of procs) p.stop();
	let timer: ReturnType<typeof setTimeout> | undefined;
	const timedOut = new Promise<"timeout">((resolve) => {
		timer = setTimeout(() => resolve("timeout"), graceMs);
	});
	const outcome = await Promise.race([
		Promise.all(procs.map((p) => p.done)).then(() => "done" as const),
		timedOut,
	]);
	clearTimeout(timer);
	if (outcome === "timeout") {
		for (const p of procs) p.stop("SIGKILL");
	}
}

export async function dev(options: DevOptions): Promise<void> {
	const cwd = process.cwd();
	const configFile = resolve(options.config);
	const fsWatchers: { close: () => void }[] = [];
	const supervised: SupervisedProcess[] = [];
	let stopping: Promise<void> | undefined;
	const stop = () => {
		stopping ??= (async () => {
			for (const w of fsWatchers) {
				try {
					w.close();
				} catch {}
			}
			await stopAll(supervised);
		})();
		return stopping;
	};
	const screen =
		process.stdin.isTTY === true &&
		process.stdout.isTTY === true &&
		options.env.TERM !== "dumb";
	const restarts = new Map<string, () => void>();
	const view: DevView = screen
		? createScreenView({
				onQuit: () => void shutdown(0),
				onRestart: (name) => restarts.get(name)?.(),
				env: options.env,
			})
		: createStreamView();
	const shutdown = async (exitCode: number) => {
		await stop();
		view.close();
		process.exit(exitCode);
	};
	const { log } = view;
	if (!screen) intro("slotform dev");
	for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
		process.on(signal, () => void shutdown(0));
	}

	let behind = false;
	const regenerate = async () => {
		const project = await loadProject({
			configPath: options.config,
			cwd,
			env: options.env,
			log,
			reload: true,
		});
		await generateProject(project);
		return project.graph;
	};
	const forceColor =
		screen &&
		options.env.NO_COLOR === undefined &&
		options.env.FORCE_COLOR === undefined;

	try {
		assertSettled(cwd);
		const graph = await regenerate();
		const [processes, setup, watchers] = await Promise.all([
			graph.resolve(cliSlots.devProcesses),
			graph.resolve(cliSlots.devSetup),
			graph.resolve(cliSlots.devWatchers),
		]);

		const claimed = new Map<number, string>();
		for (const spec of processes) {
			if (spec.defaultPort === undefined) continue;
			const holder = claimed.get(spec.defaultPort);
			if (holder !== undefined) {
				throw new SlotformError(
					`${holder} and ${spec.name} both listen on port ${spec.defaultPort}: give one of them another port in slotform.config.ts.`,
					"DEV_PORT_TAKEN",
				);
			}
			claimed.set(spec.defaultPort, spec.name);
		}

		for (const task of setup) {
			log.step(`Setup: ${task.name}`);
			await task.run();
		}
		if (stopping) return;
		completedGeneration(cwd);

		let generating: Promise<void> = Promise.resolve();
		const again = (why: string) => {
			generating = generating.then(async () => {
				log.step(`${why}, regenerating...`);
				try {
					await regenerate();
					behind = false;
				} catch (err) {
					behind = true;
					log.warn(`Regeneration failed: ${messageOf(err)}`);
				}
			});
			return generating;
		};
		for (const spec of watchers) {
			fsWatchers.push(
				attachWatcher({
					spec,
					cwd,
					log,
					behind: () => behind,
					regenerate: () => again(`Files changed in ${spec.path}`),
				}),
			);
		}

		let configDebounce: ReturnType<typeof setTimeout>;
		fsWatchers.push(
			watch(dirname(configFile), (_event, filename) => {
				if (filename !== basename(configFile)) return;
				clearTimeout(configDebounce);
				configDebounce = setTimeout(
					() => void again("Config changed"),
					WATCH_DEBOUNCE_MS,
				);
			}),
		);

		const settles = new Map<string, (ready: boolean) => void>();
		const readiness = new Map<string, Promise<boolean>>(
			processes.map((spec) => [
				spec.name,
				new Promise<boolean>((resolve) => settles.set(spec.name, resolve)),
			]),
		);
		const upstreams = (spec: ProcessSpec): Array<Promise<boolean>> =>
			(spec.proxiesTo ?? []).flatMap((origin) => {
				const holder = claimed.get(Number(new URL(origin).port));
				const ready =
					holder === undefined || holder === spec.name
						? undefined
						: readiness.get(holder);
				return ready === undefined ? [] : [ready];
			});

		const launch = (spec: ProcessSpec) => {
			const { readyPattern } = spec;
			const settleReady = settles.get(spec.name);
			let ready = false;
			let live = false;
			let restarting = false;
			const portUrl =
				spec.defaultPort === undefined
					? undefined
					: `http://localhost:${spec.defaultPort}`;
			const proc = supervise({
				env: options.env,
				spec: forceColor
					? { ...spec, env: { FORCE_COLOR: "1", ...spec.env } }
					: spec,
				onLaunch: (attempt) => {
					live = true;
					ready = readyPattern === undefined;
					if (ready) settleReady?.(true);
					view.status(
						spec.name,
						ready
							? { kind: "ready", url: portUrl }
							: { kind: "starting", attempt },
					);
				},
				onOutput: (stream, line) => {
					view.output(spec.name, stream, line);
					const text = stripVTControlCharacters(line);
					if (ready || !readyPattern?.test(text)) return;
					ready = true;
					const url = URL_IN_TEXT.exec(text)?.[0] ?? portUrl;
					view.status(spec.name, { kind: "ready", url });
					settleReady?.(true);
				},
				onLifecycle: (event) => {
					live = false;
					ready = false;
					view.status(spec.name, {
						kind: "exited",
						code: event.code,
						signal: event.signal,
					});
					settleReady?.(false);
					if (stopping) return;
					if (restarting) {
						restarting = false;
						return;
					}
					if (event.code === null && event.signal === null) {
						log.error(
							`could not start ${spec.name}: ${event.stderrTail.trim()}`,
						);
						void shutdown(1);
					} else if (event.portInUse) {
						log.warn(
							`[${spec.name}] port ${event.detectedPort ?? "unknown"} already in use; ` +
								`see stderr for details.`,
						);
					} else if (event.code !== 0 && event.code !== null) {
						log.warn(
							`[${spec.name}] exited with code ${event.code}` +
								(event.restartAttempt > 0
									? ` (restart attempt ${event.restartAttempt})`
									: ""),
						);
					}
				},
			});
			supervised.push(proc);
			restarts.set(spec.name, () => {
				log.step(`Restarting ${spec.name}`);
				if (live) restarting = true;
				proc.restart();
			});
		};

		await Promise.all(
			processes.map(async (spec) => {
				await Promise.all(upstreams(spec));
				if (stopping) settles.get(spec.name)?.(false);
				else launch(spec);
			}),
		);
		await Promise.all(readiness.values());
		if (stopping) return;

		log.info("Watching for changes...");
	} catch (error) {
		await stop();
		view.close();
		throw error;
	}
}
