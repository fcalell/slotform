import {
	dedupeImports,
	type MiddlewareSpec,
	renderTsSourceFile,
	type TsExpression,
	type TsImportSpec,
	type TsSourceFile,
} from "@slotform/cli/ast";
import type {
	CallbackSpec,
	MiddlewareCall,
	PluginRuntimeEntry,
	WorkerPayload,
} from "./types.ts";

export function runtimeChain(
	base: TsExpression,
	runtimes: readonly PluginRuntimeEntry[],
	middlewareChain: readonly MiddlewareCall[],
	callbacks: Readonly<Record<string, CallbackSpec>>,
): { chain: TsExpression; imports: TsImportSpec[] } {
	let chain = base;
	const runtimeImports: TsImportSpec[] = [];
	const callbackImports: TsImportSpec[] = [];
	for (const rt of runtimes) {
		runtimeImports.push(rt.import);
		const properties = Object.entries(rt.options).map(([key, value]) => ({
			key,
			value,
		}));
		const callback = callbacks[rt.plugin];
		if (callback) {
			properties.push({
				key: "callbacks",
				value: { kind: "identifier", name: callback.identifier },
			});
			callbackImports.push(callback.import);
		}
		chain = {
			kind: "call",
			callee: { kind: "member", object: chain, property: "use" },
			args: [
				{
					kind: "call",
					callee: { kind: "identifier", name: rt.identifier },
					args: [{ kind: "object", properties }],
				},
			],
		};
	}
	for (const mw of middlewareChain) {
		chain = {
			kind: "call",
			callee: { kind: "member", object: chain, property: mw.method },
			args: [mw.call],
		};
	}
	return { chain, imports: [...runtimeImports, ...callbackImports] };
}

export function aggregateWorker(payload: WorkerPayload): string {
	const { chain, imports } = runtimeChain(
		payload.base,
		payload.pluginRuntimes,
		payload.middlewareChain,
		payload.callbacks,
	);

	const mount: Array<{ key: string; value: TsExpression }> = [];
	if (payload.mcp) {
		imports.push({ source: payload.mcp.source, default: "mcp" });
		mount.push(
			{
				key: "mcp",
				value: { kind: "identifier", name: "mcp" },
			},
			{ key: "name", value: { kind: "string", value: payload.mcp.name } },
		);
		if (payload.mcp.path) {
			mount.push({
				key: "mcpPath",
				value: { kind: "string", value: payload.mcp.path },
			});
		}
	}
	if (payload.queue) {
		mount.push({
			key: "queue",
			value: { kind: "identifier", name: payload.queue.identifier },
		});
	}
	if (payload.policy) {
		mount.push({
			key: "policy",
			value: { kind: "identifier", name: payload.policy.identifier },
		});
	}
	if (payload.provided) {
		mount.push({
			key: "provided",
			value: { kind: "identifier", name: payload.provided.identifier },
		});
	}
	if (payload.scheduled) {
		mount.push({
			key: "scheduled",
			value: { kind: "identifier", name: payload.scheduled.identifier },
		});
	}
	const args: TsExpression[] = [];
	if (payload.handler || mount.length > 0) {
		args.push(
			payload.handler
				? { kind: "identifier", name: payload.handler.identifier }
				: { kind: "object", properties: [] },
		);
	}
	if (mount.length > 0) args.push({ kind: "object", properties: mount });

	const spec: TsSourceFile = {
		imports: dedupeImports([...payload.imports, ...imports]),
		statements: [
			{
				kind: "const",
				name: "worker",
				value: {
					kind: "call",
					callee: { kind: "member", object: chain, property: "handler" },
					args,
				},
			},
			{
				kind: "export-type",
				name: "AppRouter",
				type: { kind: "reference", name: "typeof worker._router" },
			},
			{ kind: "export-type-ref", source: "./operations.ts", names: ["Entity"] },
			{
				kind: "export-default",
				value: { kind: "identifier", name: "worker" },
			},
		],
	};
	return renderTsSourceFile(spec);
}

const MIDDLEWARE_PHASE_ORDER: Record<MiddlewareSpec["phase"], number> = {
	"before-cors": 0,
	"after-cors": 1,
	"before-routes": 2,
	"after-routes": 3,
	"after-context": 4,
};

function mountOrder(entries: readonly MiddlewareSpec[]): MiddlewareSpec[] {
	return [...entries].sort(
		(a, b) =>
			MIDDLEWARE_PHASE_ORDER[a.phase] - MIDDLEWARE_PHASE_ORDER[b.phase] ||
			a.order - b.order,
	);
}

export function middlewareCallsOf(
	entries: readonly MiddlewareSpec[],
): MiddlewareCall[] {
	return mountOrder(entries).map((entry) => ({
		call: entry.call,
		method: entry.phase === "after-context" ? "useAfterContext" : "use",
	}));
}

export function middlewareImportsOf(
	entries: readonly MiddlewareSpec[],
): TsImportSpec[] {
	return dedupeImports(mountOrder(entries).flatMap((entry) => entry.imports));
}
