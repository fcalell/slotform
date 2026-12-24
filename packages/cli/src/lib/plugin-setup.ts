import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { AppConfig } from "../config.ts";
import type { Change } from "./change.ts";
import { cliSlots } from "./cli-slots.ts";
import type { AnyCliPlugin } from "./create-plugin.ts";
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
	reconfiguredPlugin,
	requirementDiagnostics,
	requirementOptions,
	resolveProject,
} from "./project.ts";
import { createPromptContext } from "./prompt.ts";
import { readBytes } from "./replace-file.ts";
import {
	gitignoreWith,
	packageJsonText,
	patchedPackageJson,
	planScaffolds,
	readPackageJson,
	type ScaffoldFile,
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

export interface Amendment {
	plugin: ProjectPlugin;
	answers: Record<string, unknown>;
}

export interface PackageSource {
	readonly dir: string;
	install(packages: readonly string[]): void;
}

export interface Selection {
	project: Project;
	added: Candidate[];
	amended: Amendment[];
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
	change.install(installRoot(cwd, env), [join(cwd, "package.json")], (write) =>
		installSlotform(cwd, env, write),
	);
}

export async function selectPlugins(opts: {
	source: PackageSource;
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
	const amendments = new Map<string, Record<string, unknown>>();
	const loaded = new Map<string, { cli: AnyCliPlugin; imported: string }>();
	let asked = new Set<string>();

	for (;;) {
		opts.source.install(packages);
		for (const pkg of packages) {
			if (!loaded.has(pkg)) {
				loaded.set(pkg, await loadPluginPackage(pkg, opts.source.dir));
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
			...opts.existing
				.filter((p) => !names.has(p.name))
				.map((p) => {
					const amendment = amendments.get(p.name);
					return amendment ? reconfiguredPlugin(p, amendment) : p;
				}),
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
			packagesDir: opts.source.dir,
			env: opts.env,
		});
		const pending = candidates
			.map((c) => c.plugin.name)
			.filter((n) => !asked.has(n));
		if (pending.length > 0) {
			const given = await askPrompts(project, pending, opts.nonInteractive);
			for (const [name, value] of given.own) answers.set(name, value);
			for (const [name, value] of given.joined) amendments.set(name, value);
			asked = new Set([...asked, ...pending]);
			continue;
		}
		return {
			project,
			added: candidates,
			amended: [...amendments].flatMap(([name, answers]) => {
				const plugin = project.plugin(name);
				return plugin && Object.keys(answers).length > 0
					? [{ plugin, answers }]
					: [];
			}),
			displaced,
		};
	}
}

async function askPrompts(
	project: Project,
	plugins: readonly string[],
	nonInteractive: boolean,
): Promise<{
	own: Map<string, Record<string, unknown>>;
	joined: Map<string, Record<string, unknown>>;
}> {
	const own = new Map<string, Record<string, unknown>>();
	const joined = new Map<string, Record<string, unknown>>();
	const prompt = createPromptContext({ nonInteractive });
	const configured = project.plugins.map((p) => p.name);
	for (const spec of await project.graph.resolve(cliSlots.initPrompts)) {
		const into = plugins.includes(spec.plugin)
			? own
			: spec.joins?.some((name) => plugins.includes(name))
				? joined
				: null;
		if (into === null) continue;
		const given = await spec.ask(
			{ prompt, plugins: configured },
			Object.fromEntries(own),
		);
		into.set(spec.plugin, { ...into.get(spec.plugin), ...given });
	}
	return { own, joined };
}

export interface ScaffoldPlan {
	root: string;
	files: ScaffoldFile[];
	manifest: { before: string; content: string };
	installs: string[];
	gitignore: { before: string | null; content: string } | null;
}

export async function planScaffold(
	project: Project,
	plugins: readonly string[],
	{
		drop = [],
		previous = new Set(),
		packagesDir = project.root,
	}: {
		drop?: readonly string[];
		previous?: ReadonlySet<string>;
		packagesDir?: string;
	} = {},
): Promise<ScaffoldPlan> {
	const { graph, root } = project;
	const packages = project.plugins
		.filter((p) => plugins.includes(p.name))
		.map((p) => p.package);
	const [scaffolds, dependencies, gitignore, fields] = await Promise.all([
		graph.resolve(cliSlots.initScaffolds),
		pluginDependencies(graph, packages, {
			dir: root,
			packagesDir,
			env: project.env,
		}),
		graph.resolve(cliSlots.gitignore),
		graph.resolve(cliSlots.packageJsonFields),
	]);
	const files = await planScaffolds(
		scaffolds.filter((s) => !previous.has(s.target) || s.amend !== undefined),
		root,
	);
	const before = readFileSync(join(root, "package.json"), "utf8");
	const current = readPackageJson(root);
	const manifest = patchedPackageJson(current, {
		dependencies: {
			...manifestSpecs(root, packages),
			...dependencies.dependencies,
		},
		devDependencies: dependencies.devDependencies,
		fields,
		drop,
	});
	const existing = readBytes(join(root, ".gitignore"))?.toString() ?? null;
	const ignored =
		gitignore.length > 0 ? gitignoreWith(existing, gitignore) : null;
	return {
		root,
		files,
		manifest: { before, content: packageJsonText(manifest) },
		installs: declaredDependencies(manifest).filter(
			(name) => !declaredDependencies(current).includes(name),
		),
		gitignore: ignored === null ? null : { before: existing, content: ignored },
	};
}

function declaredDependencies(pkg: Record<string, unknown>): string[] {
	return ["dependencies", "devDependencies"].flatMap((field) => {
		const deps = pkg[field];
		return typeof deps === "object" && deps !== null ? Object.keys(deps) : [];
	});
}

export function planLines(plan: ScaffoldPlan): string[] {
	const created = plan.files
		.filter((f) => f.before === null)
		.map((f) => f.target);
	const edited = plan.files
		.filter((f) => f.before !== null)
		.map((f) => f.target);
	return [
		...(created.length > 0 ? [`Create: ${created.join(", ")}`] : []),
		...(edited.length > 0 ? [`Edit: ${edited.join(", ")}`] : []),
		...(plan.gitignore !== null ? ["Edit: .gitignore"] : []),
		...(plan.installs.length > 0
			? [`Install: ${plan.installs.join(", ")}`]
			: []),
	];
}

export function applyScaffold(change: Change, plan: ScaffoldPlan): string[] {
	const created: string[] = [];
	for (const file of plan.files) {
		if (file.before !== null)
			change.write(file.path, file.content, file.before);
		else if (change.create(file.path, file.content)) created.push(file.target);
	}
	const { manifest, gitignore } = plan;
	change.write(
		join(plan.root, "package.json"),
		manifest.content,
		manifest.before,
	);
	if (gitignore !== null) {
		change.write(
			join(plan.root, ".gitignore"),
			gitignore.content,
			gitignore.before,
		);
	}
	return created;
}
