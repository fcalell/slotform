import type { ScaffoldSpec } from "../ast/index.ts";
import type { AppConfig } from "../config.ts";
import { SlotformError } from "./errors.ts";

export type SlotKind<T> =
	| {
			type: "list";
			sortBy?: (a: ItemOf<T>, b: ItemOf<T>) => number;
			uniqueBy?: (item: ItemOf<T>) => string | undefined;
	  }
	| {
			type: "map";
			keyOf?: (key: string) => string;
			merge?: (a: unknown, b: unknown, key: string) => unknown;
	  }
	| {
			type: "value";
			seed?: (ctx: ContributionCtx) => T | Promise<T>;
			override?: boolean;
	  }
	| {
			type: "derived";
			inputs: Record<string, Slot<unknown>>;
			compute: (
				inputs: Record<string, unknown>,
				ctx: ContributionCtx,
			) => T | Promise<T>;
	  };

export interface SlotTarget<T> {
	readonly source: string;
	readonly name: string;
	readonly _type?: T;
	contribute(
		fn: (
			ctx: ContributionCtx,
		) => ContributionValue<T> | Promise<ContributionValue<T>>,
	): Contribution<T>;
}

export interface Slot<T> extends SlotTarget<T> {
	readonly __brand: "slot";
	readonly id: symbol;
	readonly kind: SlotKind<T>;
}

/** A reference to another plugin's slot by its owner and name, for contributing without loading the owner's package. */
export interface SlotRef<T> extends SlotTarget<T> {
	readonly __brand: "ref";
}

type ItemOf<T> = T extends readonly (infer U)[] ? U : never;

export type ContributionValue<T> = [T] extends [readonly (infer U)[]]
	? U | U[] | undefined
	: [T] extends [Record<string, infer V>]
		? Record<string, V> | undefined
		: T | undefined;

export interface Contribution<T> {
	slot: Slot<T> | SlotRef<T>;
	plugin: string;
	fn: (ctx: ContributionCtx) => unknown;
}

export interface LogContext {
	info(msg: string): void;
	warn(msg: string): void;
	success(msg: string): void;
	error(msg: string): void;
}

export interface ContributionCtx<TOptions = unknown> {
	app: AppConfig;
	options: TOptions;
	cwd: string;
	env: NodeJS.ProcessEnv;
	fileExists(path: string): Promise<boolean>;
	readFile(path: string): Promise<string>;
	log: LogContext;
	template(name: string): URL;
	scaffold(name: string, target: string): ScaffoldSpec;
	has(plugin: string): boolean;
	resolve<T>(slot: Slot<T> | SlotRef<T>): Promise<T>;
}

export class SlotError extends SlotformError {
	constructor(message: string, code: string) {
		super(message, code);
		this.name = "SlotError";
	}
}

export class SlotConflictError extends SlotError {
	constructor(slotName: string, key: string | null, contributors: string[]) {
		super(
			key === null
				? `Slot '${slotName}' received multiple contributions from ${contributors
						.map((c) => `'${c}'`)
						.join(
							", ",
						)}. value slots accept at most one contribution unless declared with override:true.`
				: `Slot '${slotName}' received duplicate key '${key}' from ${contributors
						.map((c) => `'${c}'`)
						.join(", ")}.`,
			"SLOT_CONFLICT",
		);
		this.name = "SlotConflictError";
	}
}

interface SlotIdentity {
	source: string;
	name: string;
}

interface ListOpts<T> extends SlotIdentity {
	sortBy?: (a: T, b: T) => number;
	uniqueBy?: (item: T) => string | undefined;
}

interface MapOpts<V> extends SlotIdentity {
	keyOf?: (key: string) => string;
	merge?: (a: V, b: V, key: string) => V | undefined;
}

interface ValueOpts<T, TOptions = unknown> extends SlotIdentity {
	seed?: (ctx: ContributionCtx<TOptions>) => T | Promise<T>;
	override?: boolean;
}

type Resolved<S> = S extends Slot<infer T> ? T : never;

interface DerivedOpts<
	T,
	I extends Record<string, Slot<unknown>>,
	TOptions = unknown,
> extends SlotIdentity {
	inputs?: I;
	compute: (
		inputs: { [K in keyof I]: Resolved<I[K]> },
		ctx: ContributionCtx<TOptions>,
	) => T | Promise<T>;
}

function attachContribute<T>(base: Omit<Slot<T>, "contribute">): Slot<T> {
	const slot = base as Slot<T>;
	(slot as { contribute: Slot<T>["contribute"] }).contribute = (fn) => ({
		slot,
		plugin: "",
		fn: fn as (ctx: ContributionCtx) => unknown,
	});
	return slot;
}

function listSlot<T>(opts: ListOpts<T>): Slot<T[]> {
	return attachContribute<T[]>({
		__brand: "slot",
		id: Symbol(`${opts.source}:${opts.name}`),
		source: opts.source,
		name: opts.name,
		kind: {
			type: "list",
			sortBy: opts.sortBy as ((a: T, b: T) => number) | undefined,
			uniqueBy: opts.uniqueBy as ((item: T) => string | undefined) | undefined,
		} as SlotKind<T[]>,
	});
}

function mapSlot<V>(opts: MapOpts<V>): Slot<Record<string, V>> {
	return attachContribute<Record<string, V>>({
		__brand: "slot",
		id: Symbol(`${opts.source}:${opts.name}`),
		source: opts.source,
		name: opts.name,
		kind: {
			type: "map",
			keyOf: opts.keyOf,
			merge: opts.merge as
				| ((a: unknown, b: unknown, key: string) => unknown)
				| undefined,
		},
	});
}

function valueSlot<T, TOptions = unknown>(
	opts: ValueOpts<T, TOptions>,
): Slot<T> {
	return attachContribute<T>({
		__brand: "slot",
		id: Symbol(`${opts.source}:${opts.name}`),
		source: opts.source,
		name: opts.name,
		kind: {
			type: "value",
			seed: opts.seed as ((ctx: ContributionCtx) => T | Promise<T>) | undefined,
			override: opts.override ?? false,
		},
	});
}

function derivedSlot<
	T,
	I extends Record<string, Slot<unknown>> = Record<string, never>,
	TOptions = unknown,
>(opts: DerivedOpts<T, I, TOptions>): Slot<T> {
	return attachContribute<T>({
		__brand: "slot",
		id: Symbol(`${opts.source}:${opts.name}`),
		source: opts.source,
		name: opts.name,
		kind: {
			type: "derived",
			inputs: opts.inputs ?? {},
			compute: opts.compute as (
				inputs: Record<string, unknown>,
				ctx: ContributionCtx,
			) => T | Promise<T>,
		},
	});
}

export const slot = {
	list: listSlot,
	map: mapSlot,
	value: valueSlot,
	derived: derivedSlot,
};

interface ComposeArgs<T> {
	slot: Slot<T>;
	results: Array<{ plugin: string; value: unknown }>;
	seedValue: { present: true; value: T } | { present: false };
}

export function composeList<T>(
	s: Slot<T[]>,
	results: Array<{ plugin: string; value: unknown }>,
): T[] {
	const out: T[] = [];
	const owners: string[] = [];
	for (const { plugin, value } of results) {
		if (value === undefined) continue;
		if (Array.isArray(value)) {
			for (const item of value) {
				out.push(item as T);
				owners.push(plugin);
			}
		} else {
			out.push(value as T);
			owners.push(plugin);
		}
	}
	const kind = s.kind as Extract<SlotKind<T[]>, { type: "list" }>;
	if (kind.uniqueBy) {
		const seen = new Map<string, string>();
		for (let i = 0; i < out.length; i++) {
			const key = (kind.uniqueBy as (item: T) => string | undefined)(
				out[i] as T,
			);
			if (key === undefined) continue;
			const prior = seen.get(key);
			if (prior !== undefined) {
				throw new SlotConflictError(`${s.source}:${s.name}`, key, [
					prior,
					owners[i] ?? "(unknown)",
				]);
			}
			seen.set(key, owners[i] ?? "(unknown)");
		}
	}
	if (kind.sortBy) out.sort(kind.sortBy as unknown as (x: T, y: T) => number);
	return out;
}

export function composeMap<V>(
	s: Slot<Record<string, V>>,
	results: Array<{ plugin: string; value: unknown }>,
): Record<string, V> {
	const kind = s.kind as Extract<SlotKind<Record<string, V>>, { type: "map" }>;
	const merge = kind.merge as
		| ((a: V, b: V, key: string) => V | undefined)
		| undefined;
	const out: Record<string, V> = {};
	const spelled = new Map<string, string>();
	const owners = new Map<string, string>();
	for (const { plugin, value } of results) {
		if (value === undefined) continue;
		if (value === null || typeof value !== "object" || Array.isArray(value)) {
			throw new SlotError(
				`Slot '${s.source}:${s.name}' received a non-object contribution from '${plugin}'; map slots expect Record<string, V>.`,
				"SLOT_CONTRIBUTION_SHAPE",
			);
		}
		for (const [key, v] of Object.entries(value)) {
			const id = kind.keyOf ? kind.keyOf(key) : key;
			const held = spelled.get(id);
			if (held === undefined) {
				spelled.set(id, key);
				out[key] = v as V;
				owners.set(id, plugin);
				continue;
			}
			const merged = merge?.(out[held] as V, v as V, id);
			if (merged === undefined) {
				throw new SlotConflictError(`${s.source}:${s.name}`, id, [
					owners.get(id) ?? "(unknown)",
					plugin,
				]);
			}
			out[held] = merged;
		}
	}
	return out;
}

export function composeValue<T>({
	slot: s,
	results,
	seedValue,
}: ComposeArgs<T>): T {
	const kind = s.kind as Extract<SlotKind<T>, { type: "value" }>;
	const defined = results.filter((r) => r.value !== undefined);

	if (defined.length === 0) {
		if (seedValue.present) return seedValue.value;
		throw new SlotError(
			`Slot '${s.source}:${s.name}' has no seed and no contributions.`,
			"SLOT_UNSEEDED",
		);
	}

	if (defined.length > 1 && !kind.override) {
		throw new SlotConflictError(
			`${s.source}:${s.name}`,
			null,
			defined.map((d) => d.plugin),
		);
	}

	return defined[defined.length - 1]?.value as T;
}

type RefsOf<S> = {
	readonly [K in keyof S]: S[K] extends Slot<infer T> ? SlotRef<T> : never;
};

/**
 * Typed references to the slots of a plugin the app may not configure: `slotsOf<typeof screens>("screens").previewGlobals.contribute(...)`.
 * Import the owner with `import type`, so its package is an optional peer: a contribution through a reference applies only when the owner is configured.
 */
export function slotsOf<
	P extends { readonly name: string; readonly slots: object },
>(owner: P["name"]): RefsOf<P["slots"]> {
	return new Proxy({} as RefsOf<P["slots"]>, {
		get: (_target, key) => {
			if (typeof key !== "string") return undefined;
			const ref: SlotRef<unknown> = {
				__brand: "ref",
				source: owner,
				name: key,
				contribute: (fn) => ({
					slot: ref,
					plugin: "",
					fn: fn as (ctx: ContributionCtx) => unknown,
				}),
			};
			return ref;
		},
	});
}
