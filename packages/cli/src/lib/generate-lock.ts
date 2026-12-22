import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";

const WAIT_MS = 30_000;
const POLL_MS = 50;

function holderOf(file: string): number | null {
	try {
		const pid = Number(readFileSync(file, "utf8"));
		return Number.isInteger(pid) && pid > 0 ? pid : null;
	} catch (error) {
		if (isErrno(error, "ENOENT")) return null;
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

export async function holdGenerate(root: string): Promise<() => void> {
	const file = join(root, GENERATED_DIR, "generate.lock");
	mkdirSync(join(root, GENERATED_DIR), { recursive: true });
	const until = Date.now() + WAIT_MS;
	for (;;) {
		try {
			writeFileSync(file, String(process.pid), { flag: "wx" });
			return () => rmSync(file, { force: true });
		} catch (error) {
			if (!isErrno(error, "EEXIST")) throw error;
		}
		const holder = holderOf(file);
		if (holder !== null && !alive(holder)) {
			rmSync(file, { force: true });
			continue;
		}
		if (Date.now() > until)
			throw new SlotformError(
				`Another \`slotform generate\` (process ${holder ?? "unknown"}) is writing this project's files. Run this again when it ends; if none is running, delete ${file}.`,
				"GENERATE_BUSY",
			);
		await sleep(POLL_MS);
	}
}
