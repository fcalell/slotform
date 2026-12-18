import type { AppConfig } from "../config.ts";
import {
	type Contribution,
	type ContributionCtx,
	composeList,
	composeMap,
	composeValue,
	type LogContext,
	type Slot,
	SlotError,
} from "./slots.ts";

export const CLI_OWNER = "cli";

export interface GraphPlugin {
	name: string;
	slots?: Record<string, Slot<unknown>>;
	contributes?: Contribution<unknown>[];
}

export interface GraphCtxFactory {
	app: AppConfig;
	cwd: string;
	env: NodeJS.ProcessEnv;
	log: LogContext;
	ctxForPlugin(
		pluginName: string,
	): Pick<
		ContributionCtx,
		"options" | "fileExists" | "readFile" | "template" | "scaffold"
	>;
}

export interface Entry<T> {
	plugin: string;
	value: T;
}

export interface Graph {
	resolve<T>(slot: Slot<T>): Promise<T>;
	entries<T>(slot: Slot<T[]>): Promise<Entry<T>[]>;
	has(plugin: string): boolean;
}

const label = (s: Slot<unknown>) => `${s.source}:${s.name}`;

export function buildGraph(
	plugins: readonly GraphPlugin[],
	ctxFactory: GraphCtxFactory,
): Graph {
	const configured = new Set(plugins.map((p) => p.name));
	const owned = (s: Slot<unknown>) => configured.has(s.source);
	const slotByName = new Map<string, symbol>();

	function claim(s: Slot<unknown>): void {
		const name = label(s);
		const held = slotByName.get(name);
		if (held !== undefined && held !== s.id) {
			throw new SlotError(
				`Slot '${name}' is defined twice: two copies of its package are installed. Every @slotform/* package must resolve to one copy; remove pnpm-lock.yaml and node_modules, then run pnpm install.`,
				"SLOT_DUPLICATE_COPY",
			);
		}
		slotByName.set(name, s.id);
	}

	for (const plugin of plugins) {
		for (const s of Object.values(plugin.slots ?? {})) {
			if (s.source !== plugin.name) {
				throw new SlotError(
					`Plugin '${plugin.name}' declares slot '${label(s)}', which belongs to '${s.source}'. A plugin declares only its own slots.`,
					"SLOT_FOREIGN_DECLARATION",
				);
			}
			claim(s);
		}
	}

	const contributions = new Map<symbol, Contribution<unknown>[]>();
	for (const plugin of plugins) {
		for (const raw of plugin.contributes ?? []) {
			const slot = raw.slot;
			if (slot.kind.type === "derived") {
				throw new SlotError(
					`Plugin '${plugin.name}' contributed to derived slot '${label(slot)}'; derived slots compute from inputs and cannot receive contributions.`,
					"SLOT_DERIVED_CONTRIBUTION",
				);
			}
			claim(slot);
			const bucket = contributions.get(slot.id) ?? [];
			bucket.push({ slot, plugin: plugin.name, fn: raw.fn });
			contributions.set(slot.id, bucket);
		}
	}

	const values = new Map<symbol, Promise<unknown>>();
	const results = new Map<symbol, Promise<Entry<unknown>[]>>();
	const pending = new Map<symbol, Slot<unknown>>();
	const waits = new Map<symbol, Map<symbol, Slot<unknown>>>();

	function makeCtx(
		pluginName: string,
		chain: readonly Slot<unknown>[],
	): ContributionCtx {
		const plug = ctxFactory.ctxForPlugin(pluginName);
		return {
			app: ctxFactory.app,
			options: plug.options,
			cwd: ctxFactory.cwd,
			env: ctxFactory.env,
			log: ctxFactory.log,
			fileExists: plug.fileExists,
			readFile: plug.readFile,
			template: plug.template,
			scaffold: plug.scaffold,
			has: (name) => configured.has(name),
			resolve: (s) => resolveSlot(s, chain),
		};
	}

	function resolveSlot<T>(
		s: Slot<T>,
		chain: readonly Slot<unknown>[],
	): Promise<T> {
		const start = chain.findIndex((c) => c.id === s.id);
		if (start >= 0) {
			const cycle = [...chain.slice(start), s].map(label);
			return Promise.reject(
				new SlotError(
					`Slot dependency cycle: ${cycle.join(" -> ")}. Break it by removing one of these reads.`,
					"SLOT_CYCLE",
				),
			);
		}
		const requester = chain.at(-1);
		const hit = values.get(s.id) as Promise<T> | undefined;
		if (hit) {
			if (requester && pending.has(s.id)) {
				const loop = waitPath(s, requester);
				if (loop) {
					return Promise.reject(
						new SlotError(
							`Slot dependency cycle: ${[requester, ...loop].map(label).join(" -> ")}. Break it by removing one of these reads.`,
							"SLOT_CYCLE",
						),
					);
				}
				wait(requester, s);
			}
			return hit;
		}
		claim(s);
		if (requester) wait(requester, s);
		pending.set(s.id, s);
		const promise = computeSlot(s, [...chain, s]).finally(() => {
			pending.delete(s.id);
			waits.delete(s.id);
		});
		values.set(s.id, promise);
		return promise;
	}

	function wait(from: Slot<unknown>, to: Slot<unknown>): void {
		const set = waits.get(from.id) ?? new Map<symbol, Slot<unknown>>();
		set.set(to.id, to);
		waits.set(from.id, set);
	}

	function waitPath(
		from: Slot<unknown>,
		to: Slot<unknown>,
		seen = new Set<symbol>(),
	): Slot<unknown>[] | null {
		if (from.id === to.id) return [from];
		if (seen.has(from.id)) return null;
		seen.add(from.id);
		for (const next of waits.get(from.id)?.values() ?? []) {
			const rest = waitPath(next, to, seen);
			if (rest) return [from, ...rest];
		}
		return null;
	}

	function absent(
		s: Slot<unknown>,
		chain: readonly Slot<unknown>[],
	): SlotError {
		return new SlotError(
			`Slot '${label(s)}' belongs to '${s.source}', which is not configured (read through ${chain.map(label).join(" -> ")}). Add ${s.source} to the config, or read it only when ctx.has("${s.source}").`,
			"SLOT_MISSING_OWNER",
		);
	}

	function contributed(
		s: Slot<unknown>,
		chain: readonly Slot<unknown>[],
	): Promise<Entry<unknown>[]> {
		const hit = results.get(s.id);
		if (hit) return hit;
		const contribs = owned(s) ? (contributions.get(s.id) ?? []) : [];
		const promise = Promise.all(
			contribs.map(async (c) => {
				try {
					return {
						plugin: c.plugin,
						value: await c.fn(makeCtx(c.plugin, chain)),
					};
				} catch (err) {
					throw wrapResolutionError(s, c.plugin, err);
				}
			}),
		);
		results.set(s.id, promise);
		return promise;
	}

	async function computeSlot<T>(
		s: Slot<T>,
		chain: readonly Slot<unknown>[],
	): Promise<T> {
		const kind = s.kind;
		if (kind.type === "derived") {
			if (!owned(s)) throw absent(s, chain);
			const entries = Object.entries(kind.inputs);
			const inputs: Record<string, unknown> = {};
			const resolved = await Promise.all(
				entries.map(([, input]) => resolveSlot(input, chain)),
			);
			entries.forEach(([key], i) => {
				inputs[key] = resolved[i];
			});
			try {
				return (await kind.compute(inputs, makeCtx(s.source, chain))) as T;
			} catch (err) {
				throw wrapResolutionError(s, s.source, err);
			}
		}

		const found = await contributed(s, chain);
		if (kind.type === "list") {
			return composeList(s as Slot<unknown[]>, found) as T;
		}
		if (kind.type === "map") {
			return composeMap(s as Slot<Record<string, unknown>>, found) as T;
		}
		if (!owned(s) && !kind.seed) throw absent(s, chain);
		let seedValue: { present: true; value: T } | { present: false } = {
			present: false,
		};
		if (kind.seed) {
			try {
				seedValue = {
					present: true,
					value: (await kind.seed(makeCtx(s.source, chain))) as T,
				};
			} catch (err) {
				throw wrapResolutionError(s, s.source, err);
			}
		}
		return composeValue({ slot: s, results: found, seedValue });
	}

	return {
		resolve: (s) => resolveSlot(s, []),
		async entries<T>(s: Slot<T[]>): Promise<Entry<T>[]> {
			await resolveSlot(s, []);
			const found = await contributed(s, []);
			return found.flatMap(({ plugin, value }) =>
				value === undefined
					? []
					: (Array.isArray(value) ? value : [value]).map((item) => ({
							plugin,
							value: item as T,
						})),
			);
		},
		has: (name) => configured.has(name),
	};
}

class SlotResolutionError extends SlotError {
	readonly cause: unknown;
	constructor(message: string, cause: unknown) {
		super(message, "SLOT_RESOLUTION");
		this.cause = cause;
		this.name = "SlotResolutionError";
		if (cause instanceof Error && cause.stack) {
			this.stack = cause.stack;
		}
	}
}

function wrapResolutionError(
	s: Slot<unknown>,
	plugin: string,
	err: unknown,
): Error {
	if (err instanceof SlotError) return err;
	const detail = err instanceof Error ? err.message : String(err);
	return new SlotResolutionError(
		`Slot '${label(s)}' failed while resolving contribution from '${plugin}': ${detail}`,
		err,
	);
}
