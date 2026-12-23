import type {
	AuthInfo,
	CallToolResult,
	McpHttpHandler,
	McpRequestContext,
	Tool,
} from "@modelcontextprotocol/server";
import type { Context } from "hono";
import { delegated, type Identity } from "../credential.ts";
import type { Executor } from "../execute.ts";
import { MCP_PATH } from "../mcp-path.ts";
import type { OperationDescriptor, Outcome } from "../operation.ts";
import { embedded, inputJsonSchema, type JsonSchema } from "../schema.ts";
import {
	listenerName,
	MCP_REVISION_META,
	MCP_SUBMISSION_META,
} from "../wire.ts";
import { ipLimited, isForbiddenOrigin } from "./guards.ts";

const TOOL_NAME = /^[A-Za-z0-9_.-]{1,128}$/;
const MAX_BODY_BYTES = 4 * 1024 * 1024;
const SERVER_VERSION = "1.0.0";

function mcpTool(executor: Executor, name: string): Tool {
	const refuse = (reason: string) => new Error(`MCP tool "${name}" ${reason}.`);
	if (!TOOL_NAME.test(name)) {
		throw refuse(
			"is not a valid name: MCP names hold 1 to 128 letters, digits, `_`, `-` and `.`",
		);
	}
	try {
		const descriptor = executor.describe(name);
		if (!descriptor) throw new Error("has no JSON Schema form");
		return {
			name,
			description: descriptor.summary ?? name,
			inputSchema: inputJsonSchema(descriptor.input) as Tool["inputSchema"],
			outputSchema: outcomeSchema(descriptor) as Tool["outputSchema"],
			_meta: { [MCP_REVISION_META]: descriptor.revision },
			...(descriptor.kind === "query"
				? { annotations: { readOnlyHint: true } }
				: descriptor.repeatable
					? { annotations: { idempotentHint: true } }
					: {}),
		};
	} catch (error) {
		const reason = error instanceof Error ? error.message : String(error);
		throw refuse(`cannot be served: ${reason}`);
	}
}

/** The tools an executor's routes serve over MCP: each operation exposed to MCP, its arguments from its input, its structured result the outcome envelope over its result and decision schemas. Throws, naming the operation, when one cannot be served. */
export function buildMcpTools(executor: Executor): Map<string, Tool> {
	const tools = new Map<string, Tool>();
	for (const [name, definition] of executor.catalog) {
		if (definition.expose.mcp !== true) continue;
		tools.set(name, mcpTool(executor, name));
	}
	return tools;
}

function outcomeSchema(descriptor: OperationDescriptor): JsonSchema {
	return {
		type: "object",
		properties: {
			status: {
				type: "string",
				enum: ["done", "decision", "refused", "applied", "failed", "unknown"],
			},
			result: descriptor.output
				? embedded(descriptor.output, "/properties/result")
				: { type: "null" },
			...(descriptor.decision
				? {
						decision: embedded(descriptor.decision, "/properties/decision"),
					}
				: {}),
			...(descriptor.revisionField === null
				? {}
				: { revision: { type: "string" } }),
			refusal: {
				type: "object",
				properties: {
					reason: { type: "string" },
					message: { type: "string" },
					issues: { type: "array" },
				},
			},
		},
		required: ["status"],
	};
}

const SAYS: Record<Exclude<Outcome["status"], "done" | "refused">, string> = {
	decision: "Nothing was applied: the operation returned a decision to review.",
	applied:
		"The change was applied, but its result is unavailable. Do not submit it again.",
	failed: "Nothing was applied: the operation failed.",
	unknown:
		"The operation may or may not have applied. Check its status before submitting again.",
};

function toResult(outcome: Outcome): CallToolResult {
	const structured = JSON.parse(JSON.stringify(outcome)) as Record<
		string,
		unknown
	>;
	const text =
		outcome.status === "done"
			? JSON.stringify(structured.result ?? null)
			: outcome.status === "refused"
				? [
						outcome.refusal.message,
						...outcome.refusal.issues.map(
							(issue) => `${issue.path.join(".")}: ${issue.message}`,
						),
					].join("\n")
				: SAYS[outcome.status];
	return {
		content: [{ type: "text", text }],
		structuredContent: structured,
		...(outcome.status === "done" || outcome.status === "decision"
			? {}
			: { isError: true as const }),
	};
}

interface CallExtra {
	context: Record<string, unknown>;
	organizationId: string | null;
}

type Sdk = typeof import("@modelcontextprotocol/server");

export interface McpEndpoint {
	fetch(
		request: Request,
		options: { parsedBody: unknown; authInfo: AuthInfo },
	): Promise<Response>;
	readBody(request: Request): Promise<string | null>;
}

export function createMcpEndpoint(options: {
	executor: Executor;
	instructions: string;
	name: string;
}): McpEndpoint {
	const { executor } = options;
	const tools = buildMcpTools(executor);
	const toolOf = (name: string): Tool | undefined => {
		const own = tools.get(name);
		if (own) return own;
		const definition = executor.definition(name);
		if (definition?.expose.mcp !== true) return undefined;
		try {
			return mcpTool(executor, name);
		} catch (error) {
			console.error(`[mcp] ${String(error)}`);
			return undefined;
		}
	};

	let sdk: Promise<Sdk> | undefined;
	const loadSdk = (): Promise<Sdk> => {
		sdk ??= import("@modelcontextprotocol/server").catch((error) => {
			sdk = undefined;
			throw error;
		});
		return sdk;
	};

	let handler: Promise<McpHttpHandler> | undefined;
	const loadHandler = (): Promise<McpHttpHandler> => {
		handler ??= build().catch((error) => {
			handler = undefined;
			throw error;
		});
		return handler;
	};

	async function build(): Promise<McpHttpHandler> {
		const { createMcpHandler, Server, ProtocolError, ProtocolErrorCode } =
			await loadSdk();
		const factory = (request: McpRequestContext) => {
			const extra = request.authInfo?.extra as CallExtra | undefined;
			if (!extra) {
				throw new Error("mcp: the request reached the server unauthenticated");
			}
			const server = new Server(
				{ name: options.name, version: SERVER_VERSION },
				{
					capabilities: { tools: {} },
					instructions:
						extra.organizationId === null
							? options.instructions
							: `${options.instructions}\n\nThis connection acts in the organization with id ${extra.organizationId}`,
				},
			);
			server.setRequestHandler("tools/list", async () => {
				const found = await executor.discover(extra.context, "mcp");
				return {
					tools: found.flatMap(({ name }) => {
						const tool = toolOf(name);
						return tool ? [tool] : [];
					}),
				};
			});
			server.setRequestHandler("tools/call", async ({ params }) => {
				const outcome = await executor.execute(
					params.name,
					params.arguments ?? {},
					{
						context: extra.context,
						via: "mcp",
						revision: stringOf(params._meta?.[MCP_REVISION_META]),
						submission: stringOf(params._meta?.[MCP_SUBMISSION_META]),
					},
				);
				if (
					outcome.status === "refused" &&
					outcome.refusal.reason === "unknown"
				) {
					throw new ProtocolError(
						ProtocolErrorCode.InvalidParams,
						`Unknown tool: ${params.name}`,
					);
				}
				return toResult(outcome);
			});
			return server;
		};
		return createMcpHandler(factory, {
			legacy: "stateless",
			maxSubscriptions: 0,
			onerror: (error) => console.error("[mcp] SDK error:", error),
		});
	}

	return {
		async fetch(request, init) {
			return (await loadHandler()).fetch(request, init);
		},
		async readBody(request) {
			const { readRequestBody } = await loadSdk();
			const read = await readRequestBody(request, MAX_BODY_BYTES);
			return read.tooLarge ? null : read.text;
		},
	};
}

function jsonRpcError(code: number, message: string, status: number): Response {
	return Response.json(
		{ jsonrpc: "2.0", error: { code, message }, id: null },
		{ status },
	);
}

const stringOf = (value: unknown): string | null =>
	typeof value === "string" ? value : null;

/** Serves one MCP request to a caller already established: the operations run as `identity`, as a delegated credential, in the context `base` the worker built for this request. */
export async function serveMcp(
	endpoint: McpEndpoint,
	request: Request,
	caller: {
		base: Record<string, unknown>;
		identity: Identity;
		clientId: string;
		scopes: string[];
		tenancy?: unknown;
		env: unknown;
	},
): Promise<Response> {
	const text = await endpoint.readBody(request);
	if (text === null) {
		return jsonRpcError(-32000, "Request body too large", 413);
	}
	let parsedBody: unknown;
	try {
		parsedBody = JSON.parse(text);
	} catch {
		return jsonRpcError(-32700, "Parse error: the body is not valid JSON", 400);
	}
	if (Array.isArray(parsedBody)) {
		return jsonRpcError(-32600, "Invalid request: batches are not served", 400);
	}

	const reqHeaders = new Headers(request.headers);
	reqHeaders.delete("cookie");
	reqHeaders.delete("authorization");
	const session = caller.identity.session as Record<string, unknown> | null;
	const expiresAt = session?.expiresAt;
	const appUrl = stringOf(
		(caller.env as Record<string, unknown> | undefined)?.APP_URL,
	);
	const authInfo: AuthInfo = {
		token: request.headers.get("authorization")?.split(/\s+/)[1] ?? "",
		clientId: caller.clientId,
		scopes: caller.scopes,
		...(expiresAt instanceof Date
			? { expiresAt: Math.floor(expiresAt.getTime() / 1000) }
			: {}),
		...(appUrl
			? { resource: new URL(`${appUrl.replace(/\/+$/, "")}${MCP_PATH}`) }
			: {}),
		extra: {
			context: {
				...caller.base,
				...(caller.tenancy === undefined ? {} : { tenancy: caller.tenancy }),
				credential: delegated(caller.identity, listenerName(caller.env)),
				reqHeaders,
				httpRequest: new Request(request.url, {
					method: request.method,
					headers: reqHeaders,
				}),
				resHeaders: new Headers(),
			},
			organizationId: stringOf(session?.activeOrganizationId),
		} satisfies CallExtra,
	};
	return endpoint.fetch(
		new Request(request.url, {
			method: request.method,
			headers: request.headers,
		}),
		{ parsedBody, authInfo },
	);
}

interface VerifiedCaller {
	user: unknown;
	session: { expiresAt: Date; activeOrganizationId: string };
	grant: { clientId: string; scopes: string[] };
	tenancy: unknown;
}

export function createMcpRoute(endpoint: McpEndpoint) {
	return async (
		c: Context,
		ctx: Record<string, unknown>,
	): Promise<Response> => {
		if (isForbiddenOrigin(c)) {
			return c.json({ code: "FORBIDDEN" }, 403);
		}
		const oauth = ctx.oauth as
			| {
					verify(request: Request): Promise<VerifiedCaller | Response>;
			  }
			| undefined;
		if (!oauth) {
			throw new Error(
				"mcp: the request context has no `oauth`; the MCP endpoint needs auth({ mcp: true }).",
			);
		}
		const verified = await oauth.verify(c.req.raw);
		if (verified instanceof Response) {
			if (verified.status === 401 && (await ipLimited(c, ctx))) {
				return c.json({ code: "TOO_MANY_REQUESTS" }, 429);
			}
			return verified;
		}
		return serveMcp(endpoint, c.req.raw, {
			base: ctx,
			identity: { user: verified.user, session: verified.session },
			clientId: verified.grant.clientId,
			scopes: verified.grant.scopes,
			tenancy: verified.tenancy,
			env: ctx.env,
		});
	};
}
