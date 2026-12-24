import type { CallContext } from "@slotform/api/client";
import type { PaginatedResult } from "@slotform/api/lib/cursor";
import type { WindowResult } from "@slotform/api/lib/window";
import type { OperationDescriptor, StreamChunk } from "@slotform/api/operation";
import { recordsOf } from "@slotform/api/query-invalidation";
import type {
	ClientExposed,
	Operation,
	ScopeOptional,
} from "@slotform/api/types";
import type { Mutation } from "@slotform/ui-core/form";
import type { FilterOf, Query, QueryHow } from "@slotform/ui-core/read";
import { mergeScope, type ScopeIds } from "@slotform/ui-core/scope";
import { hashKey, type SkipToken, skipToken } from "@tanstack/react-query";
import {
	latestChunks,
	read,
	type StreamRead,
	streamRead,
	windowRead,
} from "./read.ts";
import type { CommandOptions } from "./send.ts";
import { wholeRun } from "./stream.ts";

type Rows<O> = O extends { data: (infer R)[] } ? R[] : never;

type Given<I> = undefined extends I
	? [input?: I | SkipToken]
	: [input: I | SkipToken];

type QueryNode<I, O, P> = {
	/** The query as a `Query`: an ordinary query's answer, or the rows of a paged one, which a collection pages by the operation's declared paging. `skipToken` leaves it idle until its input exists. */
	query(
		...input: P extends "cursor"
			? Given<Omit<I, "cursor">>
			: P extends "window"
				? Given<Omit<I, "offset">>
				: Given<I>
	): P extends "cursor" | "window" ? Query<Rows<O>, FilterOf<I>> : Query<O>;
};

type StreamNode<I, O> = {
	/** The stream as a `StreamRead` of its latest chunks, in order, the oldest dropped past a bound: it opens when observed, a selection over it draws as writing until it ends, a run that breaks off is taken up where it stopped or read again from its start, and `stop()` ends it. `onDone` is called when the stream ends on its own; what it said in full is read from where the app keeps it. `skipToken` leaves it idle until its input exists. */
	query(input: I | SkipToken, options?: { onDone?: () => void }): StreamRead<O>;
};

type MutationNode<I, O> = {
	/** The mutation bound for `useMutation` and a `Form`'s `act`. */
	mutation(): Mutation<I, O>;
};

/** The app's operations as the client binds them: `api.x.y.query(input)` for a query or a stream and `api.x.y.mutation()` for a mutation, each typed from its definition. */
export type Api<T> = {
	[K in keyof ClientExposed<T>]: T[K] extends Operation<
		infer I,
		infer O,
		infer S,
		infer Kind,
		infer _D,
		infer _E,
		infer P,
		infer Streams
	>
		? Kind extends "query"
			? true extends Streams
				? StreamNode<ScopeOptional<I, S>, O>
				: QueryNode<ScopeOptional<I, S>, O, P>
			: MutationNode<ScopeOptional<I, S>, O>
		: Api<T[K]>;
};

type Call = (
	input: unknown,
	options: { signal?: AbortSignal; context?: CallContext },
) => Promise<unknown>;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

function guardKey(name: string, descriptor: OperationDescriptor): void {
	const properties = (descriptor.input as { properties?: unknown } | null)
		?.properties as Record<string, { writeOnly?: unknown }> | undefined;
	for (const [key, one] of Object.entries(properties ?? {})) {
		if (one.writeOnly === true)
			throw new Error(
				`${name}: a query's input is its cache key, so "${key}", which is write-only, cannot be one. Make it a mutation.`,
			);
	}
}

function sortColumns(
	descriptor: OperationDescriptor,
): readonly string[] | null {
	const properties = (descriptor.input as { properties?: unknown } | null)
		?.properties as
		| Record<string, { properties?: Record<string, { enum?: unknown }> }>
		| undefined;
	const columns = properties?.sort?.properties?.column?.enum;
	return Array.isArray(columns) ? (columns as string[]) : null;
}

function filterOf(input: unknown): unknown {
	if (!isPlainObject(input)) return undefined;
	const { cursor, offset, limit, sort, ...filter } = input;
	return filter;
}

function rowsOf(name: string, input: unknown): string | undefined {
	if (!isPlainObject(input)) return undefined;
	const { limit, ...rows } = input;
	return hashKey([name, rows]);
}

function queryOf(
	name: string,
	descriptor: OperationDescriptor,
	call: Call,
	ids: ScopeIds,
	lenient: boolean,
	given: unknown,
	onDone?: () => void,
): Query<unknown> {
	guardKey(name, descriptor);
	const waiting = given === skipToken;
	const input = waiting
		? undefined
		: mergeScope(ids, given, name, descriptor.scope, lenient);
	const scopeId =
		descriptor.scope && isPlainObject(input)
			? input[descriptor.scope]
			: undefined;
	const extra = {
		meta: {
			reads: descriptor.reads,
			records: recordsOf(descriptor.records, input),
			scope: descriptor.scope ? { key: descriptor.scope, id: scopeId } : null,
			lifetime: descriptor.lifetime,
			maxAge: descriptor.maxAge,
			...(descriptor.paging === "window" && { rows: rowsOf(name, input) }),
		},
		...(descriptor.lifetime === "observed" ? { gcTime: 0 } : {}),
		...(descriptor.maxAge === null ? {} : { staleTime: descriptor.maxAge }),
	};
	const queryKey = [
		"slotform",
		name,
		descriptor.paging ?? (descriptor.stream ? "stream" : "query"),
		input ?? null,
	];
	const at = (more: object) => ({ ...(input as object), ...more });
	const columns = descriptor.paging ? sortColumns(descriptor) : null;
	const how: QueryHow = descriptor.paging
		? {
				query: filterOf(given),
				sorting:
					columns && !waiting
						? {
								columns,
								by: (sort) =>
									queryOf(name, descriptor, call, ids, lenient, {
										...(given as object),
										sort,
									}),
							}
						: undefined,
			}
		: {};
	if (descriptor.stream) {
		return streamRead<unknown, readonly unknown[]>({
			queryKey,
			meta: extra.meta,
			stream: waiting
				? skipToken
				: wholeRun(
						(signal, resume) =>
							call(input, {
								signal,
								...(resume && { context: { resume } }),
							}) as Promise<AsyncIterable<StreamChunk>>,
						descriptor.resumable,
					),
			reducer: latestChunks,
			initialValue: [],
			...(onDone && { onDone }),
		});
	}
	if (descriptor.paging === "window") {
		return windowRead(
			queryKey,
			waiting,
			(offset, signal) =>
				call(at({ offset }), { signal }) as Promise<WindowResult<unknown>>,
			how,
			extra,
		);
	}
	if (descriptor.paging === "cursor") {
		return read(
			{
				...extra,
				queryKey,
				queryFn: waiting
					? skipToken
					: ({ pageParam, signal }) =>
							call(at({ cursor: pageParam }), { signal }) as Promise<
								PaginatedResult<unknown>
							>,
				initialPageParam: undefined as string | undefined,
				getNextPageParam: (last) => last.nextCursor ?? undefined,
			},
			{ ...how, kind: "pages" },
		);
	}
	return read({
		...extra,
		queryKey,
		queryFn: waiting ? skipToken : ({ signal }) => call(input, { signal }),
	});
}

function mutationOf(
	name: string,
	call: Call,
	ids: ScopeIds,
): Mutation<unknown, unknown> {
	return {
		kind: "mutation",
		path: name,
		options: {
			ids,
			call: (input, context) => call(input, { context }),
		} satisfies CommandOptions,
	};
}

function nodeAt(
	client: unknown,
	schema: Readonly<Record<string, OperationDescriptor>>,
	ids: ScopeIds,
	lenient: boolean,
	path: readonly string[],
): object {
	const name = path.join(".");
	const call: Call = (input, options) =>
		(
			path.reduce<unknown>(
				(node, segment) => (node as Record<string, unknown>)[segment],
				client,
			) as Call
		)(input, options);
	return new Proxy(
		{},
		{
			get(_, key) {
				if (typeof key !== "string") return undefined;
				const descriptor = schema[name];
				if (descriptor?.kind === "query" && key === "query") {
					return (given?: unknown, options?: { onDone?: () => void }) =>
						queryOf(
							name,
							descriptor,
							call,
							ids,
							lenient,
							given,
							options?.onDone,
						);
				}
				if (descriptor?.kind === "mutation" && key === "mutation") {
					return () => mutationOf(name, call, ids);
				}
				return nodeAt(client, schema, ids, lenient, [...path, key]);
			},
		},
	);
}

/** The client's operations bound to the scope `ids`; `lenient` lets an operation whose scope `ids` lacks pass without it (a route loader's fixed scope). */
export function apiOf<T>(
	client: unknown,
	schema: Readonly<Record<string, OperationDescriptor>>,
	ids: ScopeIds,
	lenient = false,
): Api<T> {
	return nodeAt(client, schema, ids, lenient, []) as Api<T>;
}
