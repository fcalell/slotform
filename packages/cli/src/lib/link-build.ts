import {
	cpSync,
	existsSync,
	type FSWatcher,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	renameSync,
	rmSync,
	statSync,
	watch,
} from "node:fs";
import { connect, createServer, type Socket } from "node:net";
import { basename, dirname, join, sep } from "node:path";
import { createInterface } from "node:readline";
import { z } from "zod";
import { runChild } from "./child.ts";
import { sha256 } from "./digest.ts";
import { SlotformError } from "./errors.ts";
import { GENERATED_DIR } from "./generated-dir.ts";
import { workspaceProjects } from "./install.ts";
import { tryHold } from "./lock.ts";
import { readManifest } from "./manifest.ts";
import {
	isSlotformPackage,
	type SlotformPackage,
	slotformClosure,
} from "./slotform-packages.ts";
import { SOURCE_DIGEST, sourceDigest } from "./source-digest.ts";

const packageName = z
	.string()
	.regex(/^@slotform\/[a-z0-9._-]+$/)
	.refine((name) => !name.endsWith("/..") && !name.endsWith("/."))
	.refine(isSlotformPackage);
const result = z.union([
	z.object({ error: z.string() }),
	z.object({
		packages: z.record(packageName, z.string().regex(/^[a-f0-9]{64}$/)),
	}),
]);
type BuildResult = z.infer<typeof result>;
const live = (checkout: string) => join(checkout, GENERATED_DIR, "live");
export const snapshot = (checkout: string, id: string) =>
	join(live(checkout), id);

function digest(dir: string, paths: string[]) {
	const entries: [string, string][] = [];
	function walk(file: string) {
		const path = join(dir, file);
		if (!existsSync(path)) return;
		if (statSync(path).isFile()) {
			entries.push([file, sha256(readFileSync(path))]);
			return;
		}
		for (const entry of readdirSync(path, { withFileTypes: true })) {
			if (entry.isDirectory() || entry.isFile()) walk(join(file, entry.name));
		}
	}
	for (const path of paths) walk(path);
	return sha256(JSON.stringify(entries.sort(([a], [b]) => a.localeCompare(b))));
}

function inputs(
	checkout: string,
	members: Map<SlotformPackage, string>,
	changed: (path: string) => void,
) {
	const watchers: FSWatcher[] = [];
	const excluded = new Set([
		"node_modules",
		"dist",
		".turbo",
		GENERATED_DIR,
		".git",
	]);
	const global = new Set([
		"pnpm-lock.yaml",
		"pnpm-workspace.yaml",
		"turbo.json",
		"package.json",
	]);
	function attach(
		path: string,
		recursive: boolean,
		onChange: (file: string | null) => void,
	) {
		const handle = watch(path, { recursive }, (_, file) => onChange(file));
		handle.on("error", (error) => {
			handle.close();
			console.error(`Cannot watch ${path}: ${error.message}`);
		});
		watchers.push(handle);
	}
	function visit(dir: string) {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			if (
				excluded.has(entry.name) ||
				(dir === checkout && !global.has(entry.name))
			)
				continue;
			const path = join(dir, entry.name);
			if (entry.isDirectory()) visit(path);
			else if (entry.isFile()) attach(path, false, () => changed(path));
		}
	}
	try {
		for (const dir of new Set([
			checkout,
			join(checkout, "scripts"),
			...[...members.values()].map((dir) => dirname(dir)),
		])) {
			attach(dir, dir !== checkout, (file) => {
				if (!file || file.split(sep).some((part) => excluded.has(part))) return;
				if (dir !== checkout || global.has(file)) changed(join(dir, file));
			});
		}
		if (process.platform === "darwin") {
			visit(checkout);
			visit(join(checkout, "scripts"));
			for (const dir of members.values()) visit(dir);
		}
		return watchers;
	} catch (error) {
		for (const watcher of watchers) watcher.close();
		throw error;
	}
}

function membersOf(checkout: string, env: NodeJS.ProcessEnv) {
	const members = new Map<SlotformPackage, string>();
	for (const dir of workspaceProjects(checkout, env)) {
		const pkg = readManifest(join(dir, "package.json"));
		if (pkg.private !== true && pkg.name && isSlotformPackage(pkg.name))
			members.set(packageName.parse(pkg.name), dir);
	}
	return members;
}

function packageFiles(files: unknown) {
	const paths = z
		.array(
			z
				.string()
				.regex(/^[\w.-]+$/)
				.refine((path) => path !== "." && path !== ".."),
		)
		.parse(files);
	return ["package.json", ...paths];
}

export function stalePackages(
	checkout: string,
	env: NodeJS.ProcessEnv,
	packages: Partial<Record<SlotformPackage, string>>,
) {
	const members = membersOf(checkout, env);
	return Object.entries(packages).flatMap(([name, id]) => {
		const dir = isSlotformPackage(name) ? members.get(name) : undefined;
		if (!dir) return [name];
		const pkg = readManifest(join(dir, "package.json"));
		return digest(dir, packageFiles(pkg.files)) === id ? [] : [name];
	});
}

function build(
	checkout: string,
	env: NodeJS.ProcessEnv,
	members: ReturnType<typeof membersOf>,
	direct: SlotformPackage[],
) {
	function member(name: SlotformPackage) {
		const dir = members.get(name);
		if (!dir)
			throw new SlotformError(`Missing ${name} in ${checkout}.`, "LINK_FAILED");
		return dir;
	}
	const names = slotformClosure(direct, (name) =>
		readManifest(join(member(name), "package.json")),
	);
	const built = runChild(
		"pnpm",
		[
			"exec",
			"turbo",
			"run",
			"build",
			"--output-logs=errors-only",
			...names.map((name) => `--filter=${name}`),
		],
		{
			cwd: checkout,
			env,
			stdio: ["ignore", "pipe", "pipe"],
			maxBuffer: 16 * 1024 * 1024,
		},
	);
	if (!built.ok)
		throw new SlotformError(
			`Slotform build failed (${built.ending}): ${built.stdout}\n${built.stderr}`,
			"LINK_FAILED",
		);
	const packages: Partial<Record<SlotformPackage, string>> = {};
	for (const name of names) {
		const dir = member(name);
		const pkg = readManifest(join(dir, "package.json"));
		const included = packageFiles(pkg.files);
		if (
			included.includes("dist") &&
			readFileSync(join(dir, SOURCE_DIGEST), "utf8").trim() !==
				sourceDigest(dir)
		)
			throw new Error(`${name} changed during compilation`);
		const id = digest(dir, included);
		const target = snapshot(checkout, id);
		if (!existsSync(target)) {
			const temp = mkdtempSync(join(live(checkout), "stage-"));
			try {
				for (const path of included) {
					if (existsSync(join(dir, path)))
						cpSync(join(dir, path), join(temp, path), { recursive: true });
				}
				if (digest(temp, included) !== id)
					throw new Error(`${name} changed while staging`);
				renameSync(temp, target);
			} finally {
				rmSync(temp, { recursive: true, force: true });
			}
		}
		packages[name] = id;
	}
	return packages;
}

function lines(socket: Socket) {
	const reader = createInterface({ input: socket });
	reader.on("error", () => socket.destroy());
	return reader;
}

function coordinate(
	checkout: string,
	env: NodeJS.ProcessEnv,
	address: string,
	release: () => void,
) {
	const request = z.object({
		names: z.array(packageName).min(1),
		watch: z.boolean(),
	});
	const clients = new Map<Socket, z.infer<typeof request>>();
	let members: ReturnType<typeof membersOf> | undefined;
	const watchers: FSWatcher[] = [];
	let timer: ReturnType<typeof setTimeout> | undefined;
	function schedule() {
		clearTimeout(timer);
		timer = setTimeout(refresh, 250);
	}
	function refresh() {
		if (!clients.size) return;
		const requested = [
			...new Set([...clients.values()].flatMap((client) => client.names)),
		];
		try {
			if (!members || requested.some((name) => !members?.has(name))) {
				members = membersOf(checkout, env);
			}
			const next = [...clients.values()].some((client) => client.watch)
				? inputs(checkout, members, (path) => {
						if (
							["package.json", "pnpm-workspace.yaml"].includes(basename(path))
						)
							members = undefined;
						schedule();
					})
				: [];
			for (const watcher of watchers.splice(0)) watcher.close();
			watchers.push(...next);
			const packages = build(checkout, env, members, requested);
			const current = members;
			for (const [socket, { names }] of clients) {
				const closure = slotformClosure(names, (name) =>
					readManifest(join(current.get(name) ?? checkout, "package.json")),
				);
				socket.write(
					`${JSON.stringify({
						packages: Object.fromEntries(
							closure.map((name) => [name, packages[name]]),
						),
					})}\n`,
				);
			}
		} catch (error) {
			for (const socket of clients.keys())
				socket.write(
					`${JSON.stringify({
						error: error instanceof Error ? error.message : String(error),
					})}\n`,
				);
		}
	}
	rmSync(address, { force: true });
	const server = createServer((socket) => {
		socket.on("error", () => socket.destroy());
		socket.on("close", () => {
			clients.delete(socket);
			if (!clients.size) stop();
		});
		lines(socket).once("line", (line) => {
			try {
				clients.set(socket, request.parse(JSON.parse(line)));
				schedule();
			} catch {
				socket.destroy();
			}
		});
	});
	server.on("error", (error) => {
		release();
		throw error;
	});
	function stop() {
		if (!server.listening) return;
		clearTimeout(timer);
		server.close(release);
		for (const socket of clients.keys()) socket.destroy();
		for (const watcher of watchers) watcher.close();
	}
	server.listen(address);
	return stop;
}

export function subscribe(
	checkout: string,
	names: SlotformPackage[],
	env: NodeJS.ProcessEnv,
	mode: "once" | "watch",
	receive: (message: BuildResult) => void,
) {
	if (!existsSync(join(checkout, "pnpm-workspace.yaml")))
		throw new SlotformError(
			`Slotform checkout missing: ${checkout}. Link a valid checkout.`,
			"LINK_FAILED",
		);
	const dir = live(checkout);
	mkdirSync(dir, { recursive: true, mode: 0o700 });
	const address = join(dir, "build.sock");
	let closed = false;
	let stop: (() => void) | undefined;
	let socket: Socket;
	let disconnectedAt: number | undefined;
	let timer: ReturnType<typeof setTimeout> | undefined;
	function start() {
		if (closed) return;
		const release = tryHold(join(dir, "owner"));
		if (release) stop = coordinate(checkout, env, address, release);
		socket = connect(address, () => {
			disconnectedAt = undefined;
			socket.write(`${JSON.stringify({ names, watch: mode === "watch" })}\n`);
		});
		socket.on("error", () => socket.destroy());
		socket.on("close", () => {
			if (closed) return;
			disconnectedAt ??= Date.now();
			if (Date.now() - disconnectedAt > 10000) {
				receive({
					error: `Cannot connect to the Slotform coordinator at ${address}. Check the checkout and restart development.`,
				});
				return;
			}
			timer = setTimeout(start, 150);
		});
		lines(socket).on("line", (line) => {
			let message: BuildResult;
			try {
				message = result.parse(JSON.parse(line));
			} catch (error) {
				message = { error: String(error) };
			}
			receive(message);
		});
	}
	start();
	return () => {
		closed = true;
		clearTimeout(timer);
		socket.destroy();
		stop?.();
	};
}
