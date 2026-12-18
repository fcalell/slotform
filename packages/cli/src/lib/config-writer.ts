import { readFile } from "node:fs/promises";
import {
	builders,
	generateCode,
	type ProxifiedModule,
	parseModule,
} from "magicast";
import { SlotformError } from "./errors.ts";
import { isRecord } from "./is-record.ts";

interface ConfigAst {
	mod: ProxifiedModule;
	config: Record<string, unknown>;
}

export async function planConfigEdit(
	path: string,
	mutate: (ast: ConfigAst) => void | Promise<void>,
): Promise<string> {
	try {
		const source = await readFile(path, "utf8");
		const mod = parseModule(source);
		const config = getConfigObject(mod, path);
		await mutate({ mod, config });
		const { code } = generateCode(mod, {
			format: false,
			useTabs: true,
			tabWidth: 4,
			quote: "double",
		});
		return tabifyNewLines(source, code);
	} catch (error) {
		if (error instanceof EditConfigError) throw error;
		throw new EditConfigError(path, describe(error));
	}
}

function describe(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function tabifyNewLines(source: string, code: string): string {
	const untouched = new Set(source.split("\n"));
	return code
		.split("\n")
		.map((line) =>
			untouched.has(line)
				? line
				: line.replace(
						/^(\t*)((?: {4})+)/,
						(_, tabs: string, spaces: string) =>
							tabs + "\t".repeat(spaces.length / 4),
					),
		)
		.join("\n");
}

function getConfigObject(
	mod: ProxifiedModule,
	path: string,
): Record<string, unknown> {
	const defaultExport: unknown = mod.exports.default;

	if (!isRecord(defaultExport) || defaultExport.$type !== "function-call") {
		throw new EditConfigError(
			path,
			"expected `export default defineConfig({...})`",
		);
	}

	const args = defaultExport.$args;
	if (!Array.isArray(args) || args.length === 0) {
		throw new EditConfigError(path, "defineConfig() has no arguments");
	}

	const config: unknown = args[0];
	if (!isRecord(config) || config.$type !== "object") {
		throw new EditConfigError(
			path,
			"defineConfig() was not called with an object literal",
		);
	}

	return config;
}

export class EditConfigError extends SlotformError {
	constructor(path: string, detail: string) {
		super(
			`Could not edit ${path} (${detail}); nothing was changed. Make the change by hand, or keep the default export a direct \`defineConfig({ ... })\` call.`,
			"CONFIG_NOT_EDITABLE",
		);
		this.name = "EditConfigError";
	}
}

function pluginsArray(
	config: Record<string, unknown>,
	path: string,
): unknown[] {
	if (!config.plugins) config.plugins = [];
	const plugins = config.plugins;
	if (!Array.isArray(plugins)) {
		throw new EditConfigError(path, "`plugins` is not an array literal");
	}
	return plugins;
}

export function appendPluginCall(
	{ mod, config }: ConfigAst,
	path: string,
	call: { from: string; imported: string; options: Record<string, unknown> },
): void {
	const plugins = pluginsArray(config, path);
	const taken = new Set(mod.imports.$items.map((item) => item.local));
	let local = call.imported;
	for (let n = 2; taken.has(local); n++) local = `${call.imported}${n}`;
	mod.imports.$append({ from: call.from, imported: call.imported, local });
	plugins.push(
		Object.keys(call.options).length > 0
			? builders.functionCall(local, builders.raw(JSON.stringify(call.options)))
			: builders.functionCall(local),
	);
}

function pluginCall(
	mod: ProxifiedModule,
	plugins: unknown[],
	path: string,
	pkg: string,
): number {
	const bindings = mod.imports.$items.filter((item) => item.from === pkg);
	const callees = new Set(
		bindings.map((item) =>
			item.imported === "*" ? `${item.local}.` : item.local,
		),
	);
	const matches: number[] = [];
	for (let index = 0; index < plugins.length; index++) {
		const p = plugins[index];
		if (!isRecord(p) || p.$type !== "function-call") continue;
		const callee = String(p.$callee);
		const hit = [...callees].some((c) =>
			c.endsWith(".") ? callee.startsWith(c) : callee === c,
		);
		if (hit) matches.push(index);
	}
	if (matches.length !== 1) {
		throw new EditConfigError(
			path,
			matches.length === 0
				? `no call in \`plugins\` is bound to an import from ${pkg}`
				: `several calls in \`plugins\` are bound to ${pkg}`,
		);
	}
	return matches[0] ?? 0;
}

export function mergePluginOptions(
	{ mod, config }: ConfigAst,
	path: string,
	pkg: string,
	options: Record<string, unknown>,
): void {
	const plugins = pluginsArray(config, path);
	const call = plugins[pluginCall(mod, plugins, path, pkg)];
	if (!isRecord(call) || !Array.isArray(call.$args)) {
		throw new EditConfigError(
			path,
			`the call bound to ${pkg} is not a plain call`,
		);
	}
	const [first] = call.$args;
	if (first === undefined) {
		call.$args.push(builders.raw(JSON.stringify(options)));
		return;
	}
	if (!isRecord(first) || first.$type !== "object") {
		throw new EditConfigError(
			path,
			`the options of the call bound to ${pkg} are not an object literal`,
		);
	}
	Object.assign(first, options);
}

export function removePluginCall(
	{ mod, config }: ConfigAst,
	path: string,
	pkg: string,
): void {
	const plugins = pluginsArray(config, path);
	plugins.splice(pluginCall(mod, plugins, path, pkg), 1);
	const bindings = mod.imports.$items.filter((item) => item.from === pkg);
	const body = generateCode(mod).code.replace(/^import\s[\s\S]*?;\s*$/gm, "");
	for (const item of bindings) {
		if (!new RegExp(`\\b${item.local}\\b`).test(body)) {
			delete mod.imports[item.local];
		}
	}
}
