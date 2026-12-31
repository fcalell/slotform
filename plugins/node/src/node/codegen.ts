import { posix } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import {
	dedupeImports,
	renderTsSourceFile,
	type TsExpression,
	type TsImportSpec,
	type TsSourceFile,
} from "@slotform/cli/ast";
import type { BootEntry, CodegenServerPayload } from "../types.ts";

const SERVER_MODULE = "@slotform/node/server";
const SERVICES_BARREL = "src/server/services/index.ts";

function fromEntry(path: string): string {
	return posix.relative(GENERATED_DIR, path);
}

export function bundleDir(staticRoot: string | null): string {
	return posix.join(
		staticRoot === null ? "dist" : posix.dirname(staticRoot),
		"server",
	);
}

function moduleUrl(relativePath: string): TsExpression {
	return {
		kind: "new",
		callee: { kind: "identifier", name: "URL" },
		args: [
			{ kind: "string", value: relativePath },
			{
				kind: "member",
				object: { kind: "identifier", name: "import.meta" },
				property: "url",
			},
		],
	};
}

function loads(source: string): TsExpression {
	return {
		kind: "arrow",
		params: [],
		body: {
			kind: "call",
			callee: { kind: "identifier", name: "import" },
			args: [{ kind: "string", value: source }],
		},
	};
}

function copiedUrl(
	entry: BootEntry,
	bundle: boolean,
): (to: string) => TsExpression {
	return (to) => {
		const copy = entry.copy?.find((c) => c.to === to);
		if (!copy) {
			throw new Error(
				`node: boot entry "${entry.name}" boots with "${to}", which it does not copy`,
			);
		}
		return moduleUrl(bundle ? `./${to}` : fromEntry(copy.from));
	};
}

function byName<T>(record: Record<string, T>): Array<[string, T]> {
	return Object.entries(record).sort(([a], [b]) => (a < b ? -1 : 1));
}

function strings(values: readonly string[]): TsExpression {
	return {
		kind: "array",
		items: values.map((value) => ({ kind: "string", value })),
	};
}

function serveHttp(
	http: NonNullable<CodegenServerPayload["http"]>,
	bundle: boolean,
): TsExpression {
	const properties: Array<{ key: string; value: TsExpression }> = [
		{ key: "port", value: { kind: "number", value: http.port } },
	];
	if (http.host !== null) {
		properties.push({
			key: "host",
			value: { kind: "string", value: http.host },
		});
	}
	properties.push({ key: "origins", value: strings(http.origins) });
	const listeners = byName(http.listeners);
	if (listeners.length > 0) {
		properties.push({
			key: "listeners",
			value: {
				kind: "object",
				properties: listeners.map(([name, { port, host, originVar }]) => ({
					key: name,
					value: {
						kind: "object",
						properties: [
							{ key: "port", value: { kind: "number", value: port } },
							...(host === undefined
								? []
								: [
										{
											key: "host",
											value: { kind: "string" as const, value: host },
										},
									]),
							{ key: "originVar", value: { kind: "string", value: originVar } },
						],
					},
				})),
			},
		});
	}
	properties.push(
		{ key: "maxBody", value: { kind: "number", value: http.body } },
		{ key: "streamed", value: strings(http.streamed) },
	);
	if (http.upgrade)
		properties.push({ key: "upgrade", value: http.upgrade.expression });
	if (http.workerPaths.length > 0) {
		properties.push({ key: "workerPaths", value: strings(http.workerPaths) });
	}
	if (http.staticRoot !== null) {
		properties.push({
			key: "staticRoot",
			value: bundle
				? moduleUrl(posix.relative(bundleDir(http.staticRoot), http.staticRoot))
				: { kind: "string", value: http.staticRoot },
		});
		const headers = byName(http.clientHeaders);
		if (headers.length > 0) {
			properties.push({
				key: "clientHeaders",
				value: {
					kind: "object",
					properties: headers.map(([name, value]) => ({
						key: name,
						value: { kind: "string", value },
					})),
				},
			});
		}
	}
	return {
		kind: "call",
		callee: { kind: "identifier", name: "serveHttp" },
		args: [{ kind: "object", properties }],
	};
}

export function aggregateServer(payload: CodegenServerPayload): string {
	const { bundle, boot } = payload;
	const imports: TsImportSpec[] = [
		{ source: SERVER_MODULE, named: ["runNodeServer"] },
	];
	for (const entry of boot) imports.push(...(entry.imports ?? []));
	for (const entry of payload.services) {
		imports.push(...entry.imports);
	}

	const properties: Array<{ key: string; value: TsExpression }> = [
		{
			key: "env",
			value: {
				kind: "member",
				object: { kind: "identifier", name: "process" },
				property: "env",
			},
		},
	];
	if (payload.http !== null) {
		imports.push({ source: SERVER_MODULE, named: ["serveHttp"] });
		if (payload.http.upgrade) imports.push(...payload.http.upgrade.imports);
		properties.push({ key: "http", value: serveHttp(payload.http, bundle) });
	}
	properties.push({
		key: "drainMs",
		value: { kind: "number", value: payload.drain },
	});
	if (bundle) {
		properties.push({
			key: "modules",
			value: {
				kind: "object",
				properties: [
					{
						key: "worker",
						value: payload.hasWorker ? loads("./worker.ts") : { kind: "null" },
					},
					{
						key: "services",
						value: payload.hasConsumerServices
							? loads(fromEntry(SERVICES_BARREL))
							: { kind: "null" },
					},
				],
			},
		});
	} else {
		properties.push(
			{
				key: "workerModule",
				value: payload.hasWorker
					? moduleUrl(payload.workerFile ?? "./worker.ts")
					: { kind: "null" },
			},
			{
				key: "operationsModule",
				value: payload.hasWorker
					? moduleUrl("./operations.ts")
					: { kind: "null" },
			},
		);
	}
	if (!bundle) {
		properties.push({
			key: "servicesModule",
			value: payload.hasConsumerServices
				? moduleUrl(fromEntry(SERVICES_BARREL))
				: { kind: "null" },
		});
	}
	const tasks = boot.flatMap((entry) =>
		entry.boot
			? [
					{
						kind: "object" as const,
						properties: [
							{
								key: "name",
								value: { kind: "string" as const, value: entry.name },
							},
							{ key: "run", value: entry.boot(copiedUrl(entry, bundle)) },
						],
					},
				]
			: [],
	);
	if (tasks.length > 0) {
		properties.push({ key: "boot", value: { kind: "array", items: tasks } });
	}
	if (payload.services.length > 0) {
		properties.push({
			key: "services",
			value: {
				kind: "array",
				items: payload.services.map((entry) => entry.expression),
			},
		});
	}

	const spec: TsSourceFile = {
		imports: dedupeImports(imports),
		statements: [
			{
				kind: "expression",
				value: {
					kind: "call",
					callee: { kind: "identifier", name: "runNodeServer" },
					args: [{ kind: "object", properties }],
				},
			},
		],
	};

	return renderTsSourceFile(spec);
}
