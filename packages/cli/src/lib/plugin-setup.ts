import { readFileSync } from "node:fs";
import { join } from "node:path";
import { log } from "@clack/prompts";
import type { AppConfig } from "../config.ts";
import type { Change } from "./change.ts";
import { cliSlots } from "./cli-slots.ts";
import type { AnyCliPlugin } from "./create-plugin.ts";
import { isErrno } from "./errno.ts";
import { SlotformError } from "./errors.ts";
import { PLUGIN_NAMES, pluginPackage } from "./first-party.ts";
import { installRoot, installSlotform } from "./install.ts";
import { pluginDependencies } from "./plugin-dependencies.ts";
import {
	type ChooseRequirement,
	candidatePlugin,
	loadPluginPackage,
	missingRequirements,
	type Project,
	type ProjectPlugin,
	requirementDiagnostics,
	requirementOptions,
	resolveProject,
} from "./project.ts";
import { createPromptContext } from "./prompt.ts";
import {
	createScaffolds,
	gitignoreWith,
	packageJsonText,
	patchedPackageJson,
	readPackageJson,
} from "./scaffold.ts";
import { slotformSpec } from "./slotform-packages.ts";

export const DEFAULT_DOMAIN = "example.com";

export function packageOf(name: string): string {
	return (PLUGIN_NAMES as readonly string[]).includes(name)
		? pluginPackage(name)
		: name;
}

export interface Candidate {
	plugin: ProjectPlugin;
	imported: string;
	answers: Record<string, unknown>;
}

export interface Selection {
	project: Project;
	added: Candidate[];
	displaced: ProjectPlugin[];
}

function manifestSpecs(
	cwd: string,
	packages: readonly string[],
): Record<string, string> {
	const pkg = readPackageJson(cwd);
	const declared = (name: string) =>
		["dependencies", "devDependencies"].some((field) => {
			const deps = pkg[field];
			return typeof deps === "object" && deps !== null && name in deps;
		});
	return Object.fromEntries(
		packages
			.filter((name) => !declared(name))
			.map((name) => [
				name,
				name.startsWith("@slotform/") ? slotformSpec() : "latest",
			]),
	);
}

export function installPackages(
	change: Change,
	cwd: string,
	packages: readonly string[],
	env: NodeJS.ProcessEnv,
): void {
	const additions = manifestSpecs(cwd, packages);
	if (Object.keys(additions).length > 0) {
		change.write(
			join(cwd, "package.json"),
			packageJsonText(
				patchedPackageJson(readPackageJson(cwd), { dependencies: additions }),
			),
		);
	}
	change.install(installRoot(cwd, env), [join(cwd, "package.json")], () =>
		installSlotform(cwd, env),
	);
}

export async function selectPlugins(opts: {
	change: Change;
	cwd: string;
	config: string;
	app: AppConfig;
	existing: readonly ProjectPlugin[];
	picked: readonly string[];
	choose: ChooseRequirement | null;
	nonInteractive: boolean;
	env: NodeJS.ProcessEnv;
}): Promise<Selection> {
	const packages = [...new Set(opts.picked.map(packageOf))];
	const answers = new Map<string, Record<string, unknown>>();
	const loaded = new Map<string, { cli: AnyCliPlugin; imported: string }>();
	let asked = new Set<string>();

	for (;;) {
		installPackages(opts.change, opts.cwd, packages, opts.env);
		for (const pkg of packages) {
			if (!loaded.has(pkg)) {
				loaded.set(pkg, await loadPluginPackage(pkg, opts.cwd));
			}
		}
		const candidates = packages.map((pkg) => {
			const found = loaded.get(pkg);
			if (!found)
				throw new SlotformError(`${pkg} did not load.`, "PLUGIN_LOAD_FAILED");
			return {
				plugin: candidatePlugin(found.cli, answers.get(found.cli.name)),
				imported: found.imported,
				answers: answers.get(found.cli.name) ?? {},
			};
		});
		const names = new Set(candidates.map((c) => c.plugin.name));
		const present = [
			...opts.existing.filter((p) => !names.has(p.name)),
			...candidates.map((c) => c.plugin),
		];
		const displaced = opts.existing.filter((p) =>
			requirementDiagnostics(present).some(
				(d) =>
					d.chain?.includes(p.name) &&
					candidates.some((c) => d.chain?.includes(c.plugin.name)),
			),
		);
		const kept = present.filter((p) => !displaced.includes(p));

		const missing = missingRequirements(kept);
		if (missing.length > 0) {
			for (const { plugin, req } of missing) {
				const name =
					typeof req === "string"
						? req
						: opts.choose
							? await opts.choose(req, plugin)
							: (() => {
									throw new SlotformError(
										`${plugin} requires one of ${requirementOptions(req).join(", ")}, and choosing one needs a terminal.`,
										"CHOICE_REQUIRED",
									);
								})();
				const pkg = packageOf(name);
				if (pkg === name && !name.includes("/") && !name.startsWith("@")) {
					throw new SlotformError(
						`${plugin} requires "${name}", which is no Slotform plugin; install its package and add it first.`,
						"MISSING_REQUIREMENT",
					);
				}
				if (!packages.includes(pkg)) packages.push(pkg);
			}
			continue;
		}

		const project = resolveProject({
			config: opts.config,
			app: opts.app,
			plugins: kept,
			cwd: opts.cwd,
			env: opts.env,
		});
		const pending = candidates
			.map((c) => c.plugin.name)
			.filter((n) => !asked.has(n));
		if (pending.length > 0) {
			const given = await askPrompts(project, pending, opts.nonInteractive);
			for (const [name, value] of given) answers.set(name, value);
			asked = new Set([...asked, ...pending]);
			continue;
		}
		return { project, added: candidates, displaced };
	}
}

async function askPrompts(
	project: Project,
	plugins: readonly string[],
	nonInteractive: boolean,
): Promise<Map<string, Record<string, unknown>>> {
	const answers = new Map<string, Record<string, unknown>>();
	const prompt = createPromptContext({ nonInteractive });
	const configured = project.plugins.map((p) => p.name);
	for (const spec of await project.graph.resolve(cliSlots.initPrompts)) {
		if (!plugins.includes(spec.plugin)) continue;
		answers.set(
			spec.plugin,
			await spec.ask(
				{ prompt, plugins: configured },
				Object.fromEntries(answers),
			),
		);
	}
	return answers;
}

export async function applyScaffold(
	change: Change,
	project: Project,
	plugins: readonly string[],
	{
		drop = [],
		previous = new Set(),
	}: { drop?: readonly string[]; previous?: ReadonlySet<string> } = {},
): Promise<string[]> {
	const { graph, root } = project;
	const [scaffolds, dependencies, gitignore, fields] = await Promise.all([
		graph.resolve(cliSlots.initScaffolds),
		pluginDependencies(
			graph,
			project.plugins
				.filter((p) => plugins.includes(p.name))
				.map((p) => p.package),
			root,
			project.env,
		),
		graph.resolve(cliSlots.gitignore),
		graph.resolve(cliSlots.packageJsonFields),
	]);
	const { created, edited } = await createScaffolds(
		change,
		scaffolds.filter((s) => !previous.has(s.target) || s.amend !== undefined),
		root,
	);
	change.write(
		join(root, "package.json"),
		packageJsonText(
			patchedPackageJson(readPackageJson(root), {
				...dependencies,
				fields,
				drop,
			}),
		),
	);
	const ignorePath = join(root, ".gitignore");
	let existing: string | null = null;
	try {
		existing = readFileSync(ignorePath, "utf8");
	} catch (error) {
		if (!isErrno(error, "ENOENT")) throw error;
	}
	const ignore = gitignoreWith(existing, gitignore);
	if (ignore !== null && gitignore.length > 0) change.write(ignorePath, ignore);
	if (created.length > 0) log.success(`Created: ${created.join(", ")}`);
	if (edited.length > 0) log.success(`Edited: ${edited.join(", ")}`);
	return created;
}
