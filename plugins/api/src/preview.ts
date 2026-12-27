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
	type Failed,
	type OperationDescriptor,
	type Outcome,
	RefusalError,
	type RefusalReason,
	type Refused,
	type StreamFrame,
} from "./operation.ts";

interface Wire {
	decode(request: Request): Promise<unknown>;
	reply(output: unknown, versioned: boolean): Response;
	replyError(error: ORPCError<string, unknown>): Response;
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
	replyError: (error) =>
		toFetchResponse(codec.encode(outcomeOfError(error), undefined as never)),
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
	for await (const chunk of chunks) {
		at += 1;
		yield { status: "chunk", run, at, chunk };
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

function outcomeOfError(error: ORPCError<string, unknown>): Refused | Failed {
	const reason = REASONS[error.code];
	return reason
		? {
				status: "refused",
				refusal: { reason, message: error.message, issues: [] },
			}
		: { status: "failed" };
}

const jsonWire: Wire = {
	async decode(request) {
		const text = await request.text();
		if (text !== "") return JSON.parse(text);
		return Object.fromEntries(new URL(request.url).searchParams);
	},
	reply: (output) => Response.json(output ?? null),
	replyError: (error) =>
		Response.json(
			{ code: error.code, message: error.message },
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
}

/** Read the failure thrown by a fixture, or null for an unexpected error. */
export function previewFailure(error: unknown): PreviewFailure | null {
	if (error instanceof RefusalError) {
		return { code: CODES[error.refusal.reason], message: error.message };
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
	operation: OperationDescriptor | undefined,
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
		fail({ code, status, message }: PreviewFailure): Response {
			const error = new ORPCError(code, { status, message });
			return operation?.stream
				? wire.replyFrames(single(outcomeOfError(error)))
				: wire.replyError(error);
		},
	};
}
