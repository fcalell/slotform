import { type ChildProcess, spawn } from "node:child_process";
import { createInterface } from "node:readline";
import type { ProcessExit, ProcessSpec } from "../specs.ts";

const PORT_CONFLICT =
	/(?:EADDRINUSE|already in use|unavailable)(?:.*?(?::|port\s+)(\d{2,5}))?|port\s+(\d{2,5})\s+is\s+(?:already in use|unavailable)/i;

const DEFAULT_MAX_RESTARTS = 3;
const STDERR_TAIL_BYTES = 4 * 1024;

export type OutputStream = "stdout" | "stderr";

interface SuperviseOptions {
	spec: ProcessSpec;
	env: NodeJS.ProcessEnv;
	onOutput(stream: OutputStream, line: string): void;
	onLaunch?: (attempt: number) => void;
	onLifecycle?: (event: ProcessExit) => void;
}

export interface SupervisedProcess {
	name: string;
	current(): ChildProcess | null;
	readonly done: Promise<ProcessExit>;
	stop(signal?: NodeJS.Signals): void;
	restart(): void;
}

function restartBackoffMs(attempt: number): number {
	if (attempt <= 0) return 0;
	const ms = 250 * 2 ** (attempt - 1);
	return Math.min(ms, 10_000);
}

export function supervise(opts: SuperviseOptions): SupervisedProcess {
	const { spec } = opts;
	const policy = spec.restart ?? "never";
	const maxRestarts = spec.maxRestarts ?? DEFAULT_MAX_RESTARTS;

	let attempt = 0;
	let stopped = false;
	let relaunch = false;
	let finished = false;
	let pendingRestart: ReturnType<typeof setTimeout> | null = null;
	let currentChild: ChildProcess | null = null;
	let lastEvent: ProcessExit | null = null;
	let resolveDone!: (e: ProcessExit) => void;
	const newRun = () =>
		new Promise<ProcessExit>((resolve) => {
			resolveDone = (e) => {
				finished = true;
				resolve(e);
			};
		});
	let done = newRun();

	const signalGroup = (signal: NodeJS.Signals) => {
		const pid = currentChild?.pid;
		if (pid === undefined) return;
		try {
			process.kill(-pid, signal);
		} catch {}
	};

	const launch = () => {
		const stderrChunks: Buffer[] = [];
		let stderrSize = 0;

		const child = spawn(spec.command, spec.args, {
			stdio: ["ignore", "pipe", "pipe"],
			env: { ...opts.env, ...spec.env },
			detached: true,
		});
		currentChild = child;
		opts.onLaunch?.(attempt);

		if (child.stdout) {
			const rl = createInterface({ input: child.stdout });
			rl.on("line", (line) => opts.onOutput("stdout", line));
		}

		if (child.stderr) {
			child.stderr.on("data", (chunk: Buffer) => {
				stderrChunks.push(chunk);
				stderrSize += chunk.length;
				while (stderrSize > STDERR_TAIL_BYTES && stderrChunks.length > 1) {
					const head = stderrChunks.shift();
					if (head) stderrSize -= head.length;
				}
			});
			const rl = createInterface({ input: child.stderr });
			rl.on("line", (line) => opts.onOutput("stderr", line));
		}

		let settled = false;
		const settle = (
			code: number | null,
			signal: NodeJS.Signals | null,
		): void => {
			if (settled) return;
			settled = true;
			const stderrText = Buffer.concat(stderrChunks).toString("utf-8");
			const stderrTail =
				stderrText.length > STDERR_TAIL_BYTES
					? stderrText.slice(-STDERR_TAIL_BYTES)
					: stderrText;

			const match = PORT_CONFLICT.exec(stderrTail);
			const portInUse = match !== null;
			const portNamed = match?.[1] ?? match?.[2];
			const detectedPort =
				portNamed !== undefined
					? Number(portNamed)
					: match === null
						? null
						: (spec.defaultPort ?? null);

			const event: ProcessExit = {
				code,
				signal,
				restartAttempt: attempt,
				portInUse,
				detectedPort,
				stderrTail,
			};

			lastEvent = event;
			opts.onLifecycle?.(event);

			let vetoed = false;
			if (spec.onExit) {
				try {
					const decision = spec.onExit(event);
					if (decision && decision.restart === false) vetoed = true;
				} catch {
					vetoed = true;
				}
			}

			if (stopped) {
				resolveDone(event);
				return;
			}
			if (relaunch) {
				relaunch = false;
				launch();
				return;
			}

			const policyAllows =
				policy === "always" || (policy === "on-crash" && code !== 0);
			const restart = !vetoed && policyAllows && attempt < maxRestarts;

			if (!restart) {
				resolveDone(event);
				return;
			}

			attempt++;
			const delay = restartBackoffMs(attempt);
			pendingRestart = setTimeout(() => {
				pendingRestart = null;
				if (stopped) return;
				launch();
			}, delay);
		};

		child.once("close", (code, signal) => {
			settle(code, signal);
		});
		child.once("error", (err) => {
			stderrChunks.push(Buffer.from(`${err.message}\n`));
			settle(null, null);
		});
	};

	launch();

	return {
		name: spec.name,
		current: () => currentChild,
		get done() {
			return done;
		},
		stop(signal) {
			stopped = true;
			if (pendingRestart) {
				clearTimeout(pendingRestart);
				pendingRestart = null;
				if (lastEvent) resolveDone(lastEvent);
			}
			signalGroup(signal ?? "SIGTERM");
		},
		restart() {
			if (stopped) return;
			attempt = 0;
			if (pendingRestart) {
				clearTimeout(pendingRestart);
				pendingRestart = null;
				launch();
				return;
			}
			if (finished) {
				finished = false;
				done = newRun();
				launch();
				return;
			}
			signalGroup(relaunch ? "SIGKILL" : "SIGTERM");
			relaunch = true;
		},
	};
}
