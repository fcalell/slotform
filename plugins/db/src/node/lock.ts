import {
	closeSync,
	linkSync,
	mkdirSync,
	openSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
	writeSync,
} from "node:fs";
import { uptime } from "node:os";
import { dirname, join } from "node:path";
import { DB_KIT_DIR } from "./layout.ts";

interface LockHandle {
	readonly path: string;
	release(): void;
}

const inProcessQueue = new Map<string, Promise<unknown>>();

const heldLocks = new Set<string>();
let exitHandlersInstalled = false;

function installExitHandlers(): void {
	if (exitHandlersInstalled) return;
	exitHandlersInstalled = true;
	const cleanup = () => {
		for (const path of heldLocks) {
			try {
				removeIfOwned(path);
			} catch {}
		}
		heldLocks.clear();
	};
	process.once("exit", cleanup);
	for (const [signal, code] of [
		["SIGINT", 130],
		["SIGTERM", 143],
	] as const) {
		process.once(signal, () => {
			cleanup();
			if (process.listenerCount(signal) === 0) process.exit(code);
		});
	}
}

function errnoCode(err: unknown): string | undefined {
	return err instanceof Error && "code" in err && typeof err.code === "string"
		? err.code
		: undefined;
}

function removeIfOwned(path: string): void {
	if (readFileSync(path, "utf-8").trim() === String(process.pid)) {
		rmSync(path, { force: true });
	}
}

const EMPTY_LOCK_STALE_MS = 5000;

function isStale(path: string): boolean {
	const { mtimeMs } = statSync(path);
	if (mtimeMs < Date.now() - uptime() * 1000) return true;
	const contents = readFileSync(path, "utf-8").trim();
	if (contents === "") return Date.now() - mtimeMs > EMPTY_LOCK_STALE_MS;
	return !pidIsAlive(Number.parseInt(contents, 10));
}

function pidIsAlive(pid: number): boolean {
	if (!Number.isFinite(pid) || pid <= 0) return false;
	try {
		process.kill(pid, 0);
		return true;
	} catch (err) {
		return errnoCode(err) === "EPERM";
	}
}

function reclaim(path: string): void {
	const aside = `${path}.${process.pid}.stale`;
	try {
		renameSync(path, aside);
	} catch (err) {
		if (errnoCode(err) === "ENOENT") return;
		throw err;
	}
	try {
		if (!isStale(aside)) linkSync(aside, path);
	} catch (err) {
		if (errnoCode(err) !== "EEXIST") throw err;
	} finally {
		rmSync(aside, { force: true });
	}
}

function tryAcquire(path: string): LockHandle | null {
	mkdirSync(dirname(path), { recursive: true });
	let fd: number;
	try {
		fd = openSync(path, "wx");
	} catch (err) {
		if (errnoCode(err) !== "EEXIST") throw err;
		let stale: boolean;
		try {
			stale = isStale(path);
		} catch (inspect) {
			if (errnoCode(inspect) === "ENOENT") return null;
			throw inspect;
		}
		if (stale) reclaim(path);
		return null;
	}
	writeSync(fd, String(process.pid));
	closeSync(fd);
	heldLocks.add(path);
	return {
		path,
		release() {
			if (!heldLocks.has(path)) return;
			heldLocks.delete(path);
			try {
				removeIfOwned(path);
			} catch {}
		},
	};
}

const LOCK_TIMEOUT_MS = 30_000;

async function waitFor(path: string): Promise<LockHandle> {
	const start = Date.now();
	let delay = 25;
	while (true) {
		const handle = tryAcquire(path);
		if (handle) return handle;
		if (Date.now() - start > LOCK_TIMEOUT_MS) {
			throw new Error(
				`db: timed out after ${LOCK_TIMEOUT_MS}ms waiting for migration lock at \`${path}\`. ` +
					`Another process appears to be holding it. If you're sure no other migration writer is running, ` +
					`delete the file and retry.`,
			);
		}
		await new Promise((r) => setTimeout(r, delay));
		delay = Math.min(delay * 2, 250);
	}
}

export async function withMigrationLock<T>(
	lockPath: string,
	task: () => Promise<T>,
): Promise<T> {
	installExitHandlers();

	const prior = inProcessQueue.get(lockPath) ?? Promise.resolve();
	const run = async () => {
		const handle = await waitFor(lockPath);
		try {
			return await task();
		} finally {
			handle.release();
		}
	};
	const tailMarker = prior.then(run, run);
	inProcessQueue.set(lockPath, tailMarker);
	try {
		return await tailMarker;
	} finally {
		if (inProcessQueue.get(lockPath) === tailMarker) {
			inProcessQueue.delete(lockPath);
		}
	}
}

export function migrationLockPath(cwd: string): string {
	return join(cwd, DB_KIT_DIR, "migration.lock");
}
