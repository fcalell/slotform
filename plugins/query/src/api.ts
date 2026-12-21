import type { CallContext } from "@slotform/api/client";
import type { OperationDescriptor } from "@slotform/api/operation";
import { recordsOf } from "@slotform/api/query-invalidation";
import type {
	ClientExposed,
	Operation,
	ScopeOptional,
} from "@slotform/api/types";
import type { Mutation } from "@slotform/ui-core/form";
import type {
	FilterOf,
	Page,
	Query,
	QueryHow,
	WindowPage,
} from "@slotform/ui-core/read";
import { mergeScope, type ScopeIds } from "@slotform/ui-core/scope";
import { type SkipToken, skipToken } from "@tanstack/react-query";
import { read, type StreamRead, streamRead, windowRead } from "./read.ts";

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
	/** The stream as a `StreamRead` of its chunks so far, in order: it opens when observed, a selection over it draws as writing until it ends, and `stop()` ends it. `onDone` gets every chunk when the stream ends on its own. `skipToken` leaves it idle until its input exists. */
	query(
		input: I | SkipToken,
		options?: { onDone?: (chunks: O) => void },
	): StreamRead<O>;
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

/** What a sent mutation carries to its options' `mutationFn`: the input with its scope filled, the id of the logical submission, and `revised`, which hears the revision its target was left at. */
export interface Sent {
	input: unknown;
	submission: string;
	revised?: (revision: string) => void;
}

/** A mutation's options' `meta`: what it declares it writes, the input fields naming the records it changes, its scope key, which the cache reads to refresh what it changed, and the ids of the scope it was made in, which its send fills the key from. */
export interface WritesMeta {
	writes: readonly string[];
	records: Readonly<Record<string, string>>;
	scope: string | null;
	ids: ScopeIds;
}

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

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

function queryOf(
	name: string,
	descriptor: OperationDescriptor,
	call: Call,
	ids: ScopeIds,
	lenient: boolean,
	given: unknown,
	onDone?: (chunks: unknown[]) => void,
): Query<unknown> {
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
		return streamRead<unknown, unknown[]>({
			queryKey,
			meta: extra.meta,
			stream: waiting
				? skipToken
				: (signal) =>
						call(input, { signal }) as Promise<AsyncIterable<unknown>>,
			reducer: (chunks, chunk) => [...chunks, chunk],
			initialValue: [],
			...(onDone && { onDone }),
		});
	}
	if (descriptor.paging === "window") {
		return windowRead(
			queryKey,
			waiting,
			(offset, signal) =>
				call(at({ offset }), { signal }) as Promise<WindowPage>,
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
							call(at({ cursor: pageParam }), { signal }) as Promise<Page>,
				initialPageParam: undefined as string | undefined,
				getNextPageParam: (last: Page) => last.nextCursor ?? undefined,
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
	descriptor: OperationDescriptor,
	call: Call,
	ids: ScopeIds,
): Mutation<unknown, unknown> {
	return {
		kind: "mutation",
		path: name,
		options: {
			mutationKey: ["slotform", name],
			mutationFn: ({ input, submission, revised }: Sent) =>
				call(input, { context: { submission, revised } }),
			meta: {
				writes: descriptor.writes,
				records: descriptor.records,
				scope: descriptor.scope,
				ids,
			} satisfies WritesMeta,
		},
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
					return (
						given?: unknown,
						options?: { onDone?: (chunks: unknown[]) => void },
					) =>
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
					return () => mutationOf(name, descriptor, call, ids);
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
