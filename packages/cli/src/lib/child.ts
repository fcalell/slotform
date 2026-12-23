import { type SpawnSyncOptions, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";

export class ChildLaunchError extends SlotformError {
	readonly cause: Error;
	constructor(message: string, cause: Error) {
		super(message, "CHILD_NOT_STARTED");
		this.cause = cause;
		this.name = "ChildLaunchError";
	}
}

export interface ChildRun {
	ok: boolean;
	ending: string;
	stdout: string;
	stderr: string;
}

export function runChild(
	command: string,
	args: readonly string[],
	options: Omit<SpawnSyncOptions, "cwd" | "encoding" | "env"> & {
		cwd?: string;
		env: NodeJS.ProcessEnv;
	},
): ChildRun {
	const { error, pid, signal, status, stdout, stderr } = spawnSync(
		command,
		args,
		{ ...options, encoding: "utf8" },
	);
	if (error && !pid) {
		const { cwd } = options;
		const why =
			cwd !== undefined && !existsSync(cwd)
				? `its working directory ${cwd} does not exist`
				: isErrno(error, "ENOENT")
					? "it is not installed or not on PATH"
					: error.message;
		throw new ChildLaunchError(`${command} could not start: ${why}.`, error);
	}
	return {
		ok: !error && status === 0,
		ending: error
			? error.message
			: signal
				? `stopped by ${signal}`
				: `exit ${status}`,
		stdout: stdout ?? "",
		stderr: stderr ?? "",
	};
}
