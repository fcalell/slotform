import { cliSlots } from "./cli-slots.ts";
import {
	type ChooseRequirement,
	type DiscoveredPlugin,
	loadInstalledPlugins,
	resolveRequiresClosure,
} from "./discovery.ts";
import type { Graph } from "./graph.ts";
import { installSlotform } from "./install.ts";
import { pluginDependencies } from "./plugin-dependencies.ts";
import { createPromptContext } from "./prompt.ts";
import {
	announceCreated,
	ensureGitignore,
	patchPackageJson,
	writeScaffoldSpecs,
} from "./scaffold.ts";

export const DEFAULT_DOMAIN = "example.com";

export async function installClosure({
	dir,
	existing,
	picked,
	writeManifest,
	pick,
	env,
}: {
	dir: string;
	existing: readonly string[];
	picked: readonly string[];
	writeManifest: (plugins: string[]) => void;
	pick?: ChooseRequirement;
	env: NodeJS.ProcessEnv;
}): Promise<{ plugins: string[]; available: DiscoveredPlugin[] }> {
	let plugins = [...picked];
	for (;;) {
		writeManifest(plugins);
		installSlotform(dir, env);
		const available = await loadInstalledPlugins(
			[...existing, ...plugins],
			dir,
		);
		const closure = (
			await resolveRequiresClosure([...existing, ...plugins], available, pick)
		).filter((n) => !existing.includes(n));
		if (closure.length === plugins.length) return { plugins, available };
		plugins = closure;
	}
}

export function withOptions(
	available: readonly DiscoveredPlugin[],
	answers: ReadonlyMap<string, Record<string, unknown>>,
): DiscoveredPlugin[] {
	return available.map((p) => ({
		...p,
		options: p.factory(answers.get(p.name) ?? {}).options,
	}));
}

export async function askPrompts(
	graph: Graph,
	plugins: readonly string[],
	nonInteractive: boolean,
): Promise<Map<string, Record<string, unknown>>> {
	const answers = new Map<string, Record<string, unknown>>(
		plugins.map((p) => [p, {}]),
	);
	const prompt = createPromptContext({ nonInteractive });
	for (const spec of await graph.resolve(cliSlots.initPrompts)) {
		if (!answers.has(spec.plugin)) continue;
		answers.set(
			spec.plugin,
			await spec.ask({ prompt }, Object.fromEntries(answers)),
		);
	}
	return answers;
}

export async function applyScaffold(
	graph: Graph,
	plugins: readonly string[],
	dir: string,
	env: NodeJS.ProcessEnv,
): Promise<string[]> {
	const [scaffolds, dependencies, gitignore, packageJsonFields] =
		await Promise.all([
			graph.resolve(cliSlots.initScaffolds),
			pluginDependencies(graph, plugins, dir),
			graph.resolve(cliSlots.gitignore),
			graph.resolve(cliSlots.packageJsonFields),
		]);
	const created = await writeScaffoldSpecs(
		scaffolds.filter((s) => plugins.includes(s.plugin)),
		dir,
	);
	announceCreated(created);
	patchPackageJson(dir, { ...dependencies, fields: packageJsonFields });
	if (gitignore.length > 0) ensureGitignore(dir, ...gitignore);
	installSlotform(dir, env);
	return created;
}
