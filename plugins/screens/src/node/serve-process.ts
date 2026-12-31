import { type ChildProcess, spawn } from "node:child_process";
import { closeSync, openSync, readFileSync } from "node:fs";
import { connect } from "node:net";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import type { ServeRun } from "../types.ts";

const READY_MS = 120_000;
const STOP_MS = 20_000;

function listening(port: number): Promise<boolean> {
	return new Promise((resolve) => {
		const socket = connect(port, "127.0.0.1");
		socket.once("connect", () => {
			socket.destroy();
			resolve(true);
		});
		socket.once("error", () => resolve(false));
	});
}

export async function startServer(
	serve: ServeRun,
	name: string,
	command: string,
	args: string[],
	env: NodeJS.ProcessEnv,
	port = serve.port,
): Promise<() => Promise<void>> {
	const logFile = join(serve.dir, `${name}.log`);
	const log = openSync(logFile, "a");
	const child: ChildProcess = spawn(command, args, {
		cwd: serve.cwd,
		stdio: serve.watch ? "inherit" : ["ignore", log, log],
		env: { ...env, ...serve.env },
		detached: true,
	});
	closeSync(log);
	const tail = () =>
		readFileSync(logFile, "utf8").trim().split("\n").slice(-20).join("\n");
	let exited = false;
	let stopping = false;
	let answered = false;
	const done = new Promise<void>((resolve) => {
		const end = () => {
			exited = true;
			resolve();
			if (answered && !stopping) {
				const last = tail();
				serve.ending.abort(
					new Error(`${name} stopped${last ? `:\n${last}` : ""}`),
				);
			}
		};
		child.once("exit", end);
		child.once("error", end);
	});
	const { pid } = child;
	const stop = async () => {
		stopping = true;
		if (exited || pid === undefined) return;
		const group = (signal: NodeJS.Signals) => {
			try {
				process.kill(-pid, signal);
			} catch {}
		};
		child.kill("SIGTERM");
		const timer = setTimeout(() => group("SIGKILL"), STOP_MS);
		await done;
		clearTimeout(timer);
		group("SIGTERM");
	};

	const deadline = Date.now() + READY_MS;
	while (!(await listening(port))) {
		const { signal } = serve.ending;
		if (signal.aborted) {
			await stop();
			throw signal.reason;
		}
		if (exited || Date.now() > deadline) {
			await stop();
			throw new Error(
				`${name} ${exited ? "stopped" : "did not answer"} on port ${port}:\n${tail()}`,
			);
		}
		await sleep(150);
	}
	answered = true;
	return stop;
}

export const nodeWatchArgs = (serve: ServeRun): string[] =>
	serve.watch ? ["--watch", "--watch-preserve-output"] : [];
