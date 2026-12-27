import { SCHEMA } from "virtual:slotform-schema";
import { previewFailure, previewTransport } from "@slotform/api/preview";
import { ORG_RULES_PATH, SCOPE_ROUTES_PATH } from "@slotform/api/wire";
import { http } from "msw/http";
import type { OperationAnswers } from "../types.ts";
import { holdRead, recordUnanswered, type ScreenState } from "./answers.ts";
import { emptyOf } from "./empty.ts";
import type { PreviewPartFactory, PreviewStory } from "./part.ts";

type Fixture = (input: unknown) => unknown;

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
	rpc: boolean,
	story: PreviewStory,
): Promise<Response> {
	const path = procedurePath(request.url, prefix);
	const operation = SCHEMA[path.join(".")];
	const kind = operation?.kind;
	const query = kind ? kind === "query" : request.method === "GET";
	const { decode, reply, fail } = previewTransport(rpc, operation);
	const found = findFixture(story.procedures, story.plugins, path);
	const owned = found?.plugin || isContainerRoute(path) || isSessionRead(path);
	const state: ScreenState = query && !owned ? story.state : "data";
	if (state === "loading") return holdRead();
	if (state === "error") return fail({ code: "INTERNAL_SERVER_ERROR" });
	if (state === "notFound") return fail({ code: "NOT_FOUND" });
	if (!found) {
		const message = `no fixture for ${path.join(".")}`;
		recordUnanswered(message);
		return fail({ code: "NOT_IMPLEMENTED", message });
	}
	let input: unknown;
	try {
		input = await decode(request);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		recordUnanswered(`the input of ${path.join(".")} is malformed: ${message}`);
		return fail({ code: "BAD_REQUEST", message });
	}
	try {
		const output = await found.fixture(input);
		if (state !== "empty") return reply(output);
		return reply(operation?.stream ? [] : emptyOf(output));
	} catch (error) {
		const thrown = previewFailure(error);
		if (thrown) {
			const lost =
				query && story.state === "data" && !isContainerRoute(path)
					? failedInData(path, input, story.params, thrown.code)
					: undefined;
			if (lost) recordUnanswered(lost);
			return fail(thrown);
		}
		const message = error instanceof Error ? error.message : String(error);
		recordUnanswered(`the fixture for ${path.join(".")} threw: ${message}`);
		return fail({ code: "INTERNAL_SERVER_ERROR", message });
	}
}

const operations: PreviewPartFactory<OperationAnswers> = ({
	prefixes,
	rpcPrefix,
}) => ({
	answers: prefixes,
	handlers: (story) =>
		prefixes.map((prefix) => {
			const rpc = prefix === rpcPrefix;
			return http.all(`*${prefix}/*`, ({ request }) =>
				answer(request, prefix, rpc, story),
			);
		}),
});

export default operations;
