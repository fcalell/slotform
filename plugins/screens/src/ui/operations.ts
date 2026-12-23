import { SCHEMA } from "virtual:slotform-schema";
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
	type Outcome,
	RefusalError,
	type RefusalReason,
	type Refused,
	type StreamFrame,
} from "@slotform/api/operation";
import { ORG_RULES_PATH, SCOPE_ROUTES_PATH } from "@slotform/api/wire";
import { http } from "msw/http";
import type { OperationAnswers } from "../types.ts";
import { holdRead, recordUnanswered, type ScreenState } from "./answers.ts";
import { emptyOf } from "./empty.ts";
import type { PreviewPartFactory, PreviewStory } from "./part.ts";

type Fixture = (input: unknown) => unknown;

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

function asORPCError(error: unknown): ORPCError<string, unknown> | null {
	if (error instanceof ORPCError) return error;
	if (error instanceof RefusalError) {
		return new ORPCError(CODES[error.refusal.reason], {
			message: error.refusal.message,
		});
	}
	if (
		!(error instanceof Error) ||
		!("code" in error) ||
		typeof error.code !== "string" ||
		!("status" in error) ||
		typeof error.status !== "number" ||
		!("defined" in error) ||
		typeof error.defined !== "boolean"
	)
		return null;
	return new ORPCError(error.code, {
		status: error.status,
		message: error.message,
		defined: error.defined,
		data: "data" in error ? error.data : undefined,
		cause: error.cause,
	});
}

function isContainerRoute(path: readonly string[]): boolean {
	const under = (route: readonly string[]) =>
		route.every((key, at) => path[at] === key);
	return under(SCOPE_ROUTES_PATH) || under(ORG_RULES_PATH);
}

const SESSION_PATH = ["auth", "session"] as const;

function isSessionRead(path: readonly string[]): boolean {
	return (
		path.length === SESSION_PATH.length &&
		SESSION_PATH.every((key, at) => path[at] === key)
	);
}

function isFixture(value: unknown): value is Fixture {
	return typeof value === "function";
}

function findFixture(
	app: unknown,
	plugins: readonly unknown[],
	path: readonly string[],
): { fixture: Fixture; plugin: boolean } | undefined {
	const trees = [app, ...plugins];
	for (const [index, tree] of trees.entries()) {
		let node = tree;
		for (const key of path) {
			if (typeof node !== "object" || node === null) {
				node = undefined;
				break;
			}
			node = Reflect.get(node, key);
		}
		if (isFixture(node)) return { fixture: node, plugin: index > 0 };
	}
	return undefined;
}

function procedurePath(url: string, prefix: string): string[] {
	const { pathname } = new URL(url);
	const at = pathname.indexOf(`${prefix}/`);
	return pathname
		.slice(at + prefix.length + 1)
		.split("/")
		.filter(Boolean)
		.map(decodeURIComponent);
}

function failedInData(
	path: readonly string[],
	input: unknown,
	params: Readonly<Record<string, string>>,
	code: string,
): string | undefined {
	const sent: unknown[] =
		typeof input === "object" && input !== null
			? Object.values(input)
			: [input];
	const named = Object.entries(params)
		.filter(([, value]) => sent.includes(value))
		.map(([name, value]) => `${name} "${value}"`);
	if (named.length === 0) return undefined;
	return `${path.join(".")} answered ${code} in the data state for the param ${named.join(", ")}: give the route an example value the procedure accepts, under its id in the params of src/app/fixtures.ts`;
}

async function answer(
	request: Request,
	prefix: string,
	wire: Wire,
	story: PreviewStory,
): Promise<Response> {
	const path = procedurePath(request.url, prefix);
	const operation = SCHEMA[path.join(".")];
	const kind = operation?.kind;
	const query = kind ? kind === "query" : request.method === "GET";
	const streams = operation?.stream === true;
	const reply = (output: unknown) =>
		streams
			? wire.replyFrames(
					framesOf(output as AsyncIterable<unknown> | Iterable<unknown>),
				)
			: wire.reply(output, typeof operation?.revisionField === "string");
	const replyError = (error: ORPCError<string, unknown>) =>
		streams
			? wire.replyFrames(single(outcomeOfError(error)))
			: wire.replyError(error);
	const found = findFixture(story.procedures, story.plugins, path);
	const owned = found?.plugin || isContainerRoute(path) || isSessionRead(path);
	const state: ScreenState = query && !owned ? story.state : "data";
	if (state === "loading") return holdRead();
	if (state === "error")
		return replyError(new ORPCError("INTERNAL_SERVER_ERROR"));
	if (state === "notFound") return replyError(new ORPCError("NOT_FOUND"));
	if (!found) {
		const message = `no fixture for ${path.join(".")}`;
		recordUnanswered(message);
		return replyError(new ORPCError("NOT_IMPLEMENTED", { message }));
	}
	let input: unknown;
	try {
		input = await wire.decode(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		recordUnanswered(`the input of ${path.join(".")} is malformed: ${message}`);
		return replyError(new ORPCError("BAD_REQUEST", { message }));
	}
	try {
		const output = await found.fixture(input);
		if (state !== "empty") return reply(output);
		return reply(streams ? [] : emptyOf(output));
	} catch (error) {
		const thrown = asORPCError(error);
		if (thrown) {
			const lost =
				query && story.state === "data" && !isContainerRoute(path)
					? failedInData(path, input, story.params, thrown.code)
					: undefined;
			if (lost) recordUnanswered(lost);
			return replyError(thrown);
		}
		const message = error instanceof Error ? error.message : String(error);
		recordUnanswered(`the fixture for ${path.join(".")} threw: ${message}`);
		return replyError(new ORPCError("INTERNAL_SERVER_ERROR", { message }));
	}
}

const operations: PreviewPartFactory<OperationAnswers> = ({
	prefixes,
	rpcPrefix,
}) => ({
	answers: prefixes,
	handlers: (story) =>
		prefixes.map((prefix) => {
			const wire = prefix === rpcPrefix ? rpcWire : jsonWire;
			return http.all(`*${prefix}/*`, ({ request }) =>
				answer(request, prefix, wire, story),
			);
		}),
});

export default operations;
