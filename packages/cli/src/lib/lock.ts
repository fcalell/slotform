import {
	existsSync,
	mkdirSync,
	readFileSync,
	renameSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname } from "node:path";
import { isErrno } from "./errno.ts";

const held = new Set<string>();

function recordedHolder(file: string): number | null {
	try {
		const pid = Number(readFileSync(file, "utf8"));
		return Number.isInteger(pid) && pid > 0 ? pid : null;
	} catch (error) {
		if (isErrno(error, "ENOENT", "ENOTDIR")) return null;
		throw error;
	}
}

function alive(pid: number): boolean {
	try {
		process.kill(pid, 0);
		return true;
	} catch (error) {
		return isErrno(error, "EPERM");
	}
}

export function holderOf(file: string): number | null {
	const pid = recordedHolder(file);
	if (pid === null) return null;
	return (pid === process.pid ? held.has(file) : alive(pid)) ? pid : null;
}

function dropAbandoned(file: string): void {
	if (recordedHolder(file) === null || holderOf(file) !== null) return;
	const aside = `${file}.${process.pid}`;
	try {
		renameSync(file, aside);
	} catch (error) {
		if (isErrno(error, "ENOENT")) return;
		throw error;
	}
	if (holderOf(aside) !== null && !existsSync(file)) renameSync(aside, file);
	else rmSync(aside, { force: true });
}

export function tryHold(file: string): (() => void) | null {
	mkdirSync(dirname(file), { recursive: true });
	dropAbandoned(file);
	try {
		writeFileSync(file, String(process.pid), { flag: "wx" });
	} catch (error) {
		if (isErrno(error, "EEXIST")) return null;
		throw error;
	}
	held.add(file);
	return () => {
		held.delete(file);
		rmSync(file, { force: true });
	};
}
