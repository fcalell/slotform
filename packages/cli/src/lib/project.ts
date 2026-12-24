import { realpathSync } from "node:fs";
import { access, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { AppConfig, PluginConfig, ValidationError } from "../config.ts";
import { loadConfig } from "./config.ts";
import { corePlugin } from "./core-plugin.ts";
import type {
	AnyCliPlugin,
	OneOfRequirement,
	Requirement,
} from "./create-plugin.ts";
import { ProjectError, SlotformError } from "./errors.ts";
import { buildGraph, type Graph } from "./graph.ts";
import { namedSlotformPackages } from "./install.ts";
import { isRecord } from "./is-record.ts";
import { cliManifest, readManifest } from "./manifest.ts";
import { toCamelCase } from "./naming.ts";
import {
	type PackageGraph,
	type PackageNode,
	resolvePackages,
} from "./package-graph.ts";
import { findPackageInfo, resolveFromApp } from "./package-info.ts";
import { createLogContext } from "./prompt.ts";
import { isSlotformPackage } from "./slotform-packages.ts";
import type { LogContext } from "./slots.ts";

const CLI_ROOT = realpathSync(fileURLToPath(new URL("../..", import.meta.url)));

/** A plugin the project runs: its name, the package its code came from, its resolved options and its definition. */
export interface ProjectPlugin {
	readonly name: string;
	readonly package: string;
	readonly label: string;
	readonly options: unknown;
	readonly requires: readonly Requirement[];
	readonly cli: AnyCliPlugin;
}

/** The resolved project: app identity, the configured plugins in a canonical order and the slot graph over them. Resolving it validates everything a command checks before it writes. */
export interface Project {
	readonly root: string;
	readonly config: string;
	readonly app: AppConfig;
	readonly plugins: readonly ProjectPlugin[];
	readonly packages: readonly PackageNode[];
	readonly graph: Graph;
	readonly env: NodeJS.ProcessEnv;
	has(name: string): boolean;
	plugin(name: string): ProjectPlugin | undefined;
}

export function configuredPlugin(entry: PluginConfig): ProjectPlugin {
	return describe(entry.__cli, entry.__package, entry.options);
}

export function candidatePlugin(
	cli: AnyCliPlugin,
	answers: unknown,
): ProjectPlugin {
	return describe(cli, cli.package, cli.configure(answers ?? {}));
}

export function reconfiguredPlugin(
	plugin: ProjectPlugin,
	answers: Record<string, unknown>,
): ProjectPlugin {
	const options = isRecord(plugin.options) ? plugin.options : {};
	return describe(
		plugin.cli,
		plugin.package,
		plugin.cli.configure({ ...options, ...answers }),
	);
}

function describe(
	cli: AnyCliPlugin,
	pkg: string,
	options: unknown,
): ProjectPlugin {
	return {
		name: cli.name,
		package: pkg,
		label: cli.label,
		options,
		requires: cli.requires(options),
		cli,
	};
}

export function requirementOptions(req: Requirement): readonly string[] {
	return typeof req === "string" ? [req] : req.oneOf;
}

const call = (name: string) => `${toCamelCase(name)}()`;

export function requirementDiagnostics(
	plugins: readonly ProjectPlugin[],
): ValidationError[] {
	const present = new Set(plugins.map((p) => p.name));
	const errors: ValidationError[] = [];
	for (const plugin of plugins) {
		for (const req of plugin.requires) {
			const options = requirementOptions(req);
			const found = options.filter((name) => present.has(name));
			if (found.length === 1) continue;
			if (found.length > 1) {
				errors.push({
					plugin: plugin.name,
					message: `requires exactly one of ${options.join(", ")}, but the config has ${found.join(" and ")}`,
					chain: [plugin.name, ...found],
					fix: `Keep one of ${found.map(call).join(", ")}.`,
				});
				continue;
			}
			errors.push({
				plugin: plugin.name,
				message:
					typeof req === "string"
						? `requires ${req}, which is not configured`
						: `requires one of ${options.join(", ")}, and none is configured`,
				chain: [plugin.name, options.join(" | ")],
				fix: `Add ${options.map(call).join(" or ")} to plugins.`,
			});
		}
	}
	return errors;
}

function present(plugin: ProjectPlugin, names: ReadonlySet<string>): string[] {
	return plugin.requires.flatMap((req) =>
		requirementOptions(req).filter((name) => names.has(name)),
	);
}

export function canonicalOrder(
	plugins: readonly ProjectPlugin[],
): ProjectPlugin[] {
	const byName = new Map(plugins.map((p) => [p.name, p]));
	const names = new Set(byName.keys());
	const ordered: ProjectPlugin[] = [];
	const seen = new Set<string>();
	const visit = (name: string): void => {
		const plugin = byName.get(name);
		if (!plugin || seen.has(name)) return;
		seen.add(name);
		for (const dep of present(plugin, names).sort()) visit(dep);
		ordered.push(plugin);
	};
	for (const name of [...names].sort()) visit(name);
	return ordered;
}

function appPackages(
	plugins: readonly ProjectPlugin[],
	cwd: string,
): PackageGraph {
	return resolvePackages(cwd, [
		...namedSlotformPackages(readManifest(join(cwd, "package.json"))),
		...plugins.map((p) => p.package).filter((pkg) => !pkg.startsWith(".")),
	]);
}

function versionDiagnostics({ nodes }: PackageGraph): ValidationError[] {
	return nodes
		.filter(
			({ name, manifest }) =>
				isSlotformPackage(name) && manifest.version !== cliManifest.version,
		)
		.map(({ name, manifest, chain }) => ({
			plugin: name,
			message: `${name} is ${manifest.version}, but @slotform/cli is ${cliManifest.version}`,
			chain,
			fix: 'Move every Slotform package together: pnpm update "@slotform/*".',
		}));
}

function refuseMismatchedInstall(
	entries: readonly PluginConfig[],
	cwd: string,
): void {
	const installed = findPackageInfo(cliManifest.name, cwd);
	const stale = entries.filter((e) => typeof e.__cli !== "object");
	if (installed?.version === cliManifest.version && stale.length === 0) {
		const root = realpathSync(installed.root);
		if (root === CLI_ROOT) return;
		throw new ProjectError([
			{
				plugin: "cli",
				message: `This @slotform/cli runs from ${CLI_ROOT}, but the app installs another copy of the same version at ${root}, and each keeps its own plugin slots`,
				chain: [cliManifest.name],
				fix: "Run the app's own CLI (pnpm slotform).",
			},
		]);
	}
	const named = stale.map(
		(e) =>
			`${e.__package} ${findPackageInfo(e.__package, cwd)?.version ?? "unknown"}`,
	);
	throw new ProjectError([
		{
			plugin: "cli",
			message: `This is @slotform/cli ${cliManifest.version}, but the app installs @slotform/cli ${installed?.version ?? "unknown"}${named.length > 0 ? ` and plugins this CLI cannot read (${named.join(", ")})` : ""}`,
			chain: [cliManifest.name],
			fix: 'Run the app\'s own CLI (pnpm slotform), or move every Slotform package together: pnpm update "@slotform/*".',
		},
	]);
}

export interface ResolveProjectOptions {
	config: string;
	app: AppConfig;
	plugins: readonly ProjectPlugin[];
	cwd: string;
	packagesDir?: string;
	env: NodeJS.ProcessEnv;
	log?: LogContext;
}

export function resolveProject(opts: ResolveProjectOptions): Project {
	const { cwd, packagesDir = cwd } = opts;
	const packages = appPackages(opts.plugins, packagesDir);
	const duplicates = opts.plugins.filter(
		(p, i) => opts.plugins.findIndex((q) => q.name === p.name) !== i,
	);
	const ordered = canonicalOrder(opts.plugins);
	const diagnostics = [
		...duplicates.map((p) => ({
			plugin: p.name,
			message: `"${p.name}" is configured more than once`,
			fix: `Keep one ${call(p.name)}.`,
		})),
		...requirementDiagnostics(ordered),
		...packages.problems,
		...versionDiagnostics(packages),
	];
	if (diagnostics.length > 0) throw new ProjectError(diagnostics);

	const byName = new Map(ordered.map((p) => [p.name, p]));
	const graph = buildGraph(
		[
			...ordered.map((p) => ({
				name: p.name,
				...p.cli.collect({ app: opts.app, options: p.options, cwd }),
			})),
			corePlugin(ordered.map((p) => p.name)),
		],
		{
			app: opts.app,
			cwd,
			env: opts.env,
			log: opts.log ?? createLogContext(),
			ctxForPlugin: (pluginName) => {
				const plugin = byName.get(pluginName);
				const noTemplates = (name: string): never => {
					throw new SlotformError(
						`'${pluginName}' has no templates; it asked for '${name}'.`,
						"PLUGIN_NO_TEMPLATES",
					);
				};
				return {
					options: plugin?.options ?? {},
					fileExists: async (path: string) => {
						try {
							await access(join(cwd, path));
							return true;
						} catch {
							return false;
						}
					},
					readFile: async (path: string) => readFile(join(cwd, path), "utf-8"),
					template: plugin
						? (name) => plugin.cli.template(name, packagesDir)
						: noTemplates,
					scaffold: plugin
						? (name, target) => plugin.cli.scaffold(name, target, packagesDir)
						: noTemplates,
				};
			},
		},
	);

	return {
		root: cwd,
		config: resolve(cwd, opts.config),
		app: opts.app,
		plugins: ordered,
		packages: packages.nodes,
		graph,
		env: opts.env,
		has: (name) => byName.has(name),
		plugin: (name) => byName.get(name),
	};
}

export async function loadProject(opts: {
	configPath: string;
	cwd: string;
	env: NodeJS.ProcessEnv;
	log?: LogContext;
	reload?: boolean;
}): Promise<Project> {
	const path = resolve(opts.cwd, opts.configPath);
	const config = await loadConfig(path, { reload: opts.reload });
	const validation = config.validate();
	if (!validation.valid) throw new ProjectError(validation.errors);
	refuseMismatchedInstall(config.plugins, opts.cwd);
	return resolveProject({
		config: path,
		app: config.app,
		plugins: config.plugins.map(configuredPlugin),
		cwd: opts.cwd,
		env: opts.env,
		log: opts.log,
	});
}

export async function loadPluginPackage(
	packageName: string,
	cwd: string,
): Promise<{ cli: AnyCliPlugin; imported: string }> {
	let path: string;
	try {
		path = resolveFromApp(packageName, cwd);
	} catch {
		throw new SlotformError(
			`${packageName} is not installed in ${cwd}.`,
			"PLUGIN_NOT_INSTALLED",
		);
	}
	let mod: Record<string, unknown>;
	try {
		mod = await import(pathToFileURL(path).href);
	} catch (cause) {
		throw new SlotformError(
			`${packageName} failed to load: ${cause instanceof Error ? cause.message : String(cause)}`,
			"PLUGIN_LOAD_FAILED",
		);
	}
	const factories = Object.entries(mod).flatMap(([imported, value]) =>
		typeof value === "function" &&
		"cli" in value &&
		typeof value.cli === "object" &&
		value.cli !== null &&
		"collect" in value.cli &&
		imported !== "default"
			? [{ imported, cli: value.cli as AnyCliPlugin }]
			: [],
	);
	const [factory, ...others] = factories;
	if (!factory) {
		throw new SlotformError(
			`${packageName} exports no plugin; export the factory plugin() returns.`,
			"PLUGIN_EXPORT_MISSING",
		);
	}
	if (others.length > 0) {
		throw new SlotformError(
			`${packageName} exports several plugins (${factories.map((f) => f.cli.name).join(", ")}); a plugin package exports one.`,
			"PLUGIN_EXPORT_AMBIGUOUS",
		);
	}
	return factory;
}

export type ChooseRequirement = (
	req: OneOfRequirement,
	plugin: string,
) => Promise<string>;

export function missingRequirements(
	plugins: readonly ProjectPlugin[],
): { plugin: string; req: Requirement }[] {
	const names = new Set(plugins.map((p) => p.name));
	return plugins.flatMap((plugin) =>
		plugin.requires
			.filter((req) => !requirementOptions(req).some((n) => names.has(n)))
			.map((req) => ({ plugin: plugin.name, req })),
	);
}
