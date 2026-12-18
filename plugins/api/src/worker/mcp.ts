import type {
	AuthInfo,
	CallToolResult,
	McpHttpHandler,
	McpRequestContext,
	Tool,
} from "@modelcontextprotocol/server";
import type { Context } from "hono";
import type { z } from "zod";
import { delegated, type Identity } from "../credential.ts";
import type { Executor } from "../execute.ts";
import type { McpProvidedTool, McpProvider } from "../mcp.ts";
import { MCP_PATH } from "../mcp-path.ts";
import type { OperationDescriptor, Outcome } from "../operation.ts";
import { inputJsonSchema, type JsonSchema } from "../schema.ts";
import { listenerName } from "../wire.ts";
import { ipLimited, isForbiddenOrigin } from "./guards.ts";

const TOOL_NAME = /^[A-Za-z0-9_.-]{1,128}$/;
const MAX_BODY_BYTES = 4 * 1024 * 1024;
const SERVER_VERSION = "1.0.0";

type Convert = (value: unknown) => unknown;

function children(schema: z.ZodType): z.ZodType[] {
	const def = schema._zod.def as unknown as Record<string, unknown>;
	const found: unknown[] = [];
	switch (def.type) {
		case "object":
			found.push(...Object.values(def.shape as Record<string, unknown>));
			break;
		case "array":
			found.push(def.element);
			break;
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "nonoptional":
		case "readonly":
		case "catch":
			found.push(def.innerType);
			break;
		case "union":
			found.push(...(def.options as unknown[]));
			break;
		case "pipe":
			found.push(def.in);
			break;
		case "record":
			found.push(def.keyType, def.valueType);
			break;
		case "tuple":
			found.push(...(def.items as unknown[]), def.rest);
			break;
		case "intersection":
			found.push(def.left, def.right);
			break;
		case "lazy":
			found.push((def.getter as () => unknown)());
			break;
	}
	return found.filter((child): child is z.ZodType => child !== undefined);
}

function containsDate(schema: z.ZodType, seen: Set<z.ZodType>): boolean {
	if (seen.has(schema)) return false;
	seen.add(schema);
	if (schema._zod.def.type === "date") return true;
	return children(schema).some((child) => containsDate(child, seen));
}

const RFC_3339 =
	/^\d{4}-\d{2}-\d{2}[Tt]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[Zz]|[+-]\d{2}:\d{2})$/;

function parseDate(text: string): Date | undefined {
	if (!RFC_3339.test(text)) return undefined;
	const date = new Date(text.toUpperCase());
	return Number.isNaN(date.getTime()) ? undefined : date;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
	if (typeof value !== "object" || value === null) return false;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
}

function datePlan(schema: z.ZodType): Convert | undefined {
	const type = schema._zod.def.type;
	switch (type) {
		case "date":
			return (value) =>
				typeof value === "string" ? (parseDate(value) ?? value) : value;
		case "object": {
			const plans: Array<[string, Convert]> = [];
			for (const [key, child] of Object.entries(
				(schema as z.ZodObject).shape as Record<string, z.ZodType>,
			)) {
				const plan = datePlan(child);
				if (plan) plans.push([key, plan]);
			}
			if (plans.length === 0) return undefined;
			return (value) => {
				if (!isPlainObject(value)) return value;
				const out = { ...value };
				for (const [key, plan] of plans) {
					if (key in out) out[key] = plan(out[key]);
				}
				return out;
			};
		}
		case "array": {
			const plan = datePlan((schema as z.ZodArray).element as z.ZodType);
			if (!plan) return undefined;
			return (value) => (Array.isArray(value) ? value.map(plan) : value);
		}
		case "optional":
		case "nullable":
		case "default":
		case "prefault":
		case "nonoptional":
		case "readonly":
		case "catch":
		case "pipe": {
			const [inner] = children(schema);
			return inner ? datePlan(inner) : undefined;
		}
		case "union": {
			const plans = children(schema)
				.map(datePlan)
				.filter((plan): plan is Convert => plan !== undefined);
			if (plans.length === 0) return undefined;
			return (value) => plans.reduce((acc, plan) => plan(acc), value);
		}
		default:
			if (containsDate(schema, new Set())) {
				throw new Error(
					`a date inside a ${type} cannot be converted from its string`,
				);
			}
			return undefined;
	}
}

interface McpTool {
	name: string;
	tool: Tool;
	convert: Convert;
}

/** The tools an executor serves over MCP: each operation exposed to MCP, its arguments from its input, its structured result the outcome envelope over its result and decision schemas. Throws, naming the operation, when one cannot be served. */
export function buildMcpTools(executor: Executor): Map<string, McpTool> {
	const tools = new Map<string, McpTool>();
	for (const [name, definition] of executor.catalog) {
		if (definition.expose.mcp !== true) continue;
		const refuse = (reason: string) =>
			new Error(`MCP tool "${name}" ${reason}.`);
		if (!TOOL_NAME.test(name)) {
			throw refuse(
				"is not a valid name: MCP names hold 1 to 128 letters, digits, `_`, `-` and `.`",
			);
		}
		try {
			const descriptor = executor.describe(name);
			if (!descriptor) throw new Error("has no JSON Schema form");
			const inputSchema = inputJsonSchema(
				descriptor.input,
			) as Tool["inputSchema"];
			const convert =
				(definition.input && datePlan(definition.input)) ??
				((args: unknown) => args);
			tools.set(name, {
				name,
				convert,
				tool: {
					name,
					description: descriptor.summary ?? name,
					inputSchema,
					outputSchema: outcomeSchema(descriptor) as Tool["outputSchema"],
					...(descriptor.kind === "query"
						? { annotations: { readOnlyHint: true } }
						: descriptor.repeatable
							? { annotations: { idempotentHint: true } }
							: {}),
				},
			});
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			throw refuse(`cannot be served: ${reason}`);
		}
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
			result: descriptor.output ?? {},
			decision: descriptor.decision ?? {},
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

function providedTool(
	provided: McpProvidedTool,
	tools: Map<string, McpTool>,
): Tool {
	if (!TOOL_NAME.test(provided.name)) {
		throw new Error(
			`MCP tool "${provided.name}" is not a valid name: MCP names hold 1 to 128 letters, digits, \`_\`, \`-\` and \`.\``,
		);
	}
	if (tools.has(provided.name)) {
		throw new Error(
			`MCP tool "${provided.name}" is an operation's name, so the provider cannot serve it.`,
		);
	}
	return {
		name: provided.name,
		description: provided.summary,
		inputSchema: provided.input as Tool["inputSchema"],
		...(provided.readOnly ? { annotations: { readOnlyHint: true } } : {}),
	};
}

export function createMcpEndpoint(options: {
	executor: Executor;
	instructions: string;
	name: string;
	provider?: McpProvider;
}): McpEndpoint {
	const { executor, provider } = options;
	const tools = buildMcpTools(executor);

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
				const provided = provider ? await provider.list(extra.context) : [];
				return {
					tools: [
						...found.flatMap(({ name }) => {
							const tool = tools.get(name);
							return tool ? [tool.tool] : [];
						}),
						...provided.map((tool) => providedTool(tool, tools)),
					],
				};
			});
			server.setRequestHandler("tools/call", async ({ params }) => {
				const tool = tools.get(params.name);
				const outcome =
					tool || !provider
						? await executor.execute(
								params.name,
								tool ? tool.convert(params.arguments ?? {}) : params.arguments,
								{ context: extra.context, via: "mcp" },
							)
						: await provider.call(
								extra.context,
								params.name,
								params.arguments ?? {},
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
