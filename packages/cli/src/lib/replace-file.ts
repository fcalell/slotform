import {
	chmodSync,
	mkdirSync,
	readFileSync,
	realpathSync,
	renameSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { dirname } from "node:path";
import { isErrno } from "./errno.ts";

export function readBytes(path: string): Buffer | null {
	try {
		return readFileSync(path);
	} catch (error) {
		if (isErrno(error, "ENOENT", "ENOTDIR")) return null;
		throw error;
	}
}

export function moveInto(staged: string, path: string): void {
	const stats = statSync(path, { throwIfNoEntry: false });
	if (stats) chmodSync(staged, stats.mode);
	else mkdirSync(dirname(path), { recursive: true });
	renameSync(staged, stats ? realpathSync(path) : path);
}

export function replaceFile(
	path: string,
	content: string | Buffer,
	staged: string,
): void {
	mkdirSync(dirname(staged), { recursive: true });
	writeFileSync(staged, content, { flush: true });
	moveInto(staged, path);
}
