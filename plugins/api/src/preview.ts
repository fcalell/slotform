import { ORPCError } from "@orpc/client";
import {
	StandardRPCJsonSerializer,
	StandardRPCSerializer,
} from "@orpc/client/standard";
import { StandardRPCCodec } from "@orpc/server/standard";
import {
	toFetchResponse,
	toStandardLazyRequest,
} from "@orpc/standard-server-fetch";
import {
	type ClientDescriptor,
	type Failed,
	type OperationDescriptor,
	type Outcome,
	type Refusal,
	RefusalError,
	type RefusalReason,
	type Refused,
	type StreamFrame,
} from "./operation.ts";

interface Wire {
	decode(request: Request): Promise<unknown>;
	reply(output: unknown, versioned: boolean): Response;
	replyError(
		error: ORPCError<string, unknown>,
		outcome: Refused | Failed,
	): Response;
	replyFrames(frames: AsyncIterable<StreamFrame>): Response;
}

const serializer = new StandardRPCSerializer(new StandardRPCJsonSerializer());
const codec = new StandardRPCCodec(serializer);

const rpcWire: Wire = {
	decode: (request) =>
		codec.decode(toStandardLazyRequest(request), undefined, undefined as never),
	reply: (output, versioned) =>
		toFetchResponse(
			codec.encode(
				{
					status: "done",
					result: output,
					...(versioned ? { revision: crypto.randomUUID() } : {}),
				} satisfies Outcome,
				undefined as never,
			),
		),
	replyError: (_, outcome) =>
		toFetchResponse(codec.encode(outcome, undefined as never)),
	replyFrames: (frames) =>
		toFetchResponse(
			codec.encode(frames[Symbol.asyncIterator](), undefined as never),
		),
};

async function* framesOf(
	chunks: AsyncIterable<unknown> | Iterable<unknown>,
): AsyncGenerator<StreamFrame> {
	const run = crypto.randomUUID();
	let at = 0;
	yield { status: "opened", run, at };
	try {
		for await (const chunk of chunks) {
			at += 1;
			yield { status: "chunk", run, at, chunk };
		}
	} catch (error) {
		const failure = previewFailure(error);
		yield failure ? failed(failure).outcome : { status: "failed" };
		return;
	}
	yield { status: "ended", run, at };
}

async function* single(frame: StreamFrame): AsyncGenerator<StreamFrame> {
	yield frame;
}

const REASONS: Partial<Record<string, RefusalReason>> = {
	NOT_FOUND: "missing",
	BAD_REQUEST: "invalid",
	FORBIDDEN: "forbidden",
	UNAUTHORIZED: "unauthenticated",
	TOO_MANY_REQUESTS: "limited",
	CONFLICT: "conflict",
};

const CODES: Record<RefusalReason, string> = {
	missing: "NOT_FOUND",
	invalid: "BAD_REQUEST",
	forbidden: "FORBIDDEN",
	unauthenticated: "UNAUTHORIZED",
	limited: "TOO_MANY_REQUESTS",
	unknown: "NOT_FOUND",
	stale: "CONFLICT",
	conflict: "CONFLICT",
	refused: "BAD_REQUEST",
};

function failed({ code, message, status, refusal }: PreviewFailure) {
	const error = new ORPCError(code, { status, message });
	const reason = REASONS[code];
	const original =
		refusal ?? (reason && { reason, message: error.message, issues: [] });
	const outcome: Refused | Failed = original
		? { status: "refused", refusal: original }
		: { status: "failed" };
	return { error, outcome };
}

const jsonWire: Wire = {
	async decode(request) {
		const text = await request.text();
		if (text !== "") return JSON.parse(text);
		return Object.fromEntries(new URL(request.url).searchParams);
	},
	reply: (output) => Response.json(output ?? null),
	replyError: (error, outcome) =>
		Response.json(
			{
				code: error.code,
				message: error.message,
				...(outcome.status === "refused" && { refusal: outcome.refusal }),
			},
			{ status: error.status },
		),
	replyFrames: (frames) =>
		new Response(
			new ReadableStream({
				async start(controller) {
					const all: StreamFrame[] = [];
					for await (const frame of frames) all.push(frame);
					controller.enqueue(new TextEncoder().encode(JSON.stringify(all)));
					controller.close();
				},
			}),
			{ headers: { "content-type": "application/json" } },
		),
};

interface PreviewFailure {
	code: string;
	status?: number;
	message?: string;
	refusal?: Refusal;
}

/** Read the failure thrown by a fixture, or null for an unexpected error. */
export function previewFailure(error: unknown): PreviewFailure | null {
	if (error instanceof RefusalError) {
		const { refusal } = error;
		return { code: CODES[refusal.reason], message: refusal.message, refusal };
	}
	if (
		error instanceof Error &&
		"code" in error &&
		typeof error.code === "string" &&
		"status" in error &&
		typeof error.status === "number" &&
		"defined" in error &&
		typeof error.defined === "boolean"
	)
		return { code: error.code, status: error.status, message: error.message };
	return null;
}

function isStream(
	value: unknown,
): value is Iterable<unknown> | AsyncIterable<unknown> {
	return (
		typeof value === "string" ||
		(value !== null &&
			typeof value === "object" &&
			(Symbol.iterator in value || Symbol.asyncIterator in value))
	);
}

/** Decode preview requests and encode fixture results for an RPC or JSON route. */
export function previewTransport(
	rpc: boolean,
	operation: ClientDescriptor | OperationDescriptor | undefined,
) {
	const wire = rpc ? rpcWire : jsonWire;
	return {
		decode: wire.decode,
		reply(output: unknown): Response {
			if (!operation?.stream)
				return wire.reply(output, typeof operation?.revisionField === "string");
			if (!isStream(output))
				throw new TypeError("A stream fixture must return an iterable.");
			return wire.replyFrames(framesOf(output));
		},
		fail(failure: PreviewFailure): Response {
			const { error, outcome } = failed(failure);
			return operation?.stream
				? wire.replyFrames(single(outcome))
				: wire.replyError(error, outcome);
		},
	};
}
