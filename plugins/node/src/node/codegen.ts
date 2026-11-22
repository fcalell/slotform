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

const SERVICES_BARREL = "src/server/services/index.ts";

// A project path as the generated entries, in GENERATED_DIR, reach it.
function fromEntry(path: string): string {
	return posix.relative(GENERATED_DIR, path);
}

// The production bundle's directory, relative to the project root: `server/`
// beside the web client's build (`dist/client`), or under `dist/` without one.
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

// Where an entry's boot task finds a file it copies: the bundle's copy beside
// it, or the source the copy is taken from.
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

// The generated server entry is a thin call into the runtime: docs/architecture/plugins/node.md, "Generated server entry".
export function aggregateServer(payload: CodegenServerPayload): string {
	const { bundle, boot } = payload;
	const imports: TsImportSpec[] = [
		{ source: "@slotform/node/server", named: ["startNodeServer"] },
	];
	for (const entry of boot) imports.push(...(entry.imports ?? []));
	// The bundle imports what the source entry loads by URL, so a bundler
	// follows it; "virtual:slotform-procedure" is the bundler's alias.
	if (bundle && payload.hasWorker) {
		imports.push({ source: "./worker.ts", default: "worker" });
	}
	if (bundle && payload.hasConsumerServices) {
		imports.push({
			source: fromEntry(SERVICES_BARREL),
			namespace: "consumerServices",
		});
	}
	for (const entry of payload.services) {
		imports.push(...entry.imports);
	}

	const properties: Array<{ key: string; value: TsExpression }> = [
		{ key: "port", value: { kind: "number", value: payload.port } },
		// The server's process entry reads its env: docs/architecture/conventions.md, "The environment".
		{
			key: "env",
			value: {
				kind: "member",
				object: { kind: "identifier", name: "process" },
				property: "env",
			},
		},
	];
	if (payload.host !== null) {
		properties.push({
			key: "host",
			value: { kind: "string", value: payload.host },
		});
	}
	properties.push({
		key: "origins",
		value: {
			kind: "array",
			items: payload.origins.map((o) => ({ kind: "string", value: o })),
		},
	});
	const listeners = Object.entries(payload.listeners).sort(([a], [b]) =>
		a < b ? -1 : 1,
	);
	if (listeners.length > 0) {
		properties.push({
			key: "listeners",
			value: {
				kind: "object",
				properties: listeners.map(([name, listener]) => {
					return {
						key: name,
						value: {
							kind: "object",
							properties: [
								{
									key: "port",
									value: { kind: "number", value: listener.port },
								},
								...(listener.host === undefined
									? []
									: [
											{
												key: "host",
												value: {
													kind: "string" as const,
													value: listener.host,
												},
											},
										]),
								{
									key: "originVar",
									value: { kind: "string", value: listener.originVar },
								},
							],
						},
					};
				}),
			},
		});
	}
	properties.push(
		{ key: "maxBody", value: { kind: "number", value: payload.bounds.body } },
		{ key: "maxFrame", value: { kind: "number", value: payload.bounds.frame } },
	);
	if (bundle) {
		properties.push({
			key: "modules",
			value: {
				kind: "object",
				properties: [
					{
						key: "worker",
						value: payload.hasWorker
							? { kind: "identifier", name: "worker" }
							: { kind: "null" },
					},
					{
						key: "services",
						value: payload.hasConsumerServices
							? {
									kind: "member",
									object: { kind: "identifier", name: "consumerServices" },
									property: "services",
								}
							: { kind: "array", items: [] },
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
				key: "procedureModule",
				value: payload.hasWorker
					? moduleUrl("./procedure.ts")
					: { kind: "null" },
			},
		);
	}
	if (payload.hasWorker) {
		properties.push({
			key: "workerPaths",
			value: {
				kind: "array",
				items: payload.workerPaths.map((p) => ({
					kind: "string",
					value: p,
				})),
			},
		});
	}
	properties.push({
		key: bundle ? "staticDir" : "staticRoot",
		value:
			payload.staticRoot === null
				? { kind: "null" }
				: bundle
					? moduleUrl(
							posix.relative(bundleDir(payload.staticRoot), payload.staticRoot),
						)
					: { kind: "string", value: payload.staticRoot },
	});
	const headers = Object.entries(payload.clientHeaders).sort(([a], [b]) =>
		a < b ? -1 : 1,
	);
	if (payload.staticRoot !== null && headers.length > 0) {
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
	if (!bundle) {
		properties.push({
			key: "servicesModule",
			value: payload.hasConsumerServices
				? moduleUrl(fromEntry(SERVICES_BARREL))
				: { kind: "null" },
		});
	}
	const tasks = boot.flatMap((entry) =>
		entry.boot ? [entry.boot(copiedUrl(entry, bundle))] : [],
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
					callee: { kind: "identifier", name: "startNodeServer" },
					args: [{ kind: "object", properties }],
				},
			},
		],
	};

	return renderTsSourceFile(spec);
}
