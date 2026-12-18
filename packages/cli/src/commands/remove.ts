import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { log, note, outro } from "@clack/prompts";
import { Change } from "../lib/change.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import { planConfigEdit, removePluginCall } from "../lib/config-writer.ts";
import { CancelledError, SlotformError } from "../lib/errors.ts";
import { formattedSource } from "../lib/format.ts";
import { GENERATED_DIR } from "../lib/generated-dir.ts";
import {
	assertUnlinked,
	installRoot,
	installSlotform,
} from "../lib/install.ts";
import {
	appClosureManifests,
	droppedPeers,
} from "../lib/plugin-dependencies.ts";
import {
	loadProject,
	type ProjectPlugin,
	requirementDiagnostics,
	resolveProject,
} from "../lib/project.ts";
import { confirm } from "../lib/prompt.ts";
import {
	packageJsonText,
	patchedPackageJson,
	readPackageJson,
} from "../lib/scaffold.ts";
import { regenerateFresh } from "./add.ts";

const SKIPPED = new Set(["node_modules", ".git", "dist", GENERATED_DIR]);
const SOURCE = /\.(?:[cm]?[jt]sx?)$/;

function importedByApp(cwd: string): Set<string> {
	const found = new Set<string>();
	const spec = /(?:from|import|require)\s*\(?\s*["']([^"'./][^"']*)["']/g;
	const visit = (dir: string): void => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			if (SKIPPED.has(entry.name)) continue;
			const path = join(dir, entry.name);
			if (entry.isDirectory()) visit(path);
			else if (SOURCE.test(entry.name)) {
				for (const match of readFileSync(path, "utf8").matchAll(spec)) {
					const name = match[1] ?? "";
					const parts = name.split("/");
					found.add(
						name.startsWith("@")
							? parts.slice(0, 2).join("/")
							: (parts[0] ?? name),
					);
				}
			}
		}
	};
	visit(cwd);
	return found;
}

export function droppedPackages(
	cwd: string,
	removed: readonly ProjectPlugin[],
	kept: readonly ProjectPlugin[],
): string[] {
	if (removed.length === 0) return [];
	const keptPackages = new Set(kept.map((p) => p.package));
	const keptDeps = new Set(
		kept.flatMap((p) => [
			...Object.keys(p.cli.dependencies),
			...Object.keys(p.cli.devDependencies),
		]),
	);
	const packages = removed
		.map((p) => p.package)
		.filter((pkg) => !pkg.startsWith(".") && !keptPackages.has(pkg));
	const declared = removed.flatMap((p) => [
		...Object.keys(p.cli.dependencies),
		...Object.keys(p.cli.devDependencies),
	]);
	const peers = droppedPeers(
		appClosureManifests(cwd),
		appClosureManifests(cwd, packages),
	);
	const used = importedByApp(cwd);
	const candidates = [...new Set([...declared, ...peers])].filter(
		(name) => !keptDeps.has(name) && !keptPackages.has(name),
	);
	const inUse = candidates.filter((name) => used.has(name));
	if (inUse.length > 0) {
		log.info(`Kept, because your code imports them: ${inUse.join(", ")}`);
	}
	return [...packages, ...candidates.filter((name) => !used.has(name))];
}

export async function remove(
	name: string,
	configPath: string,
	options: { yes: boolean; env: NodeJS.ProcessEnv },
): Promise<void> {
	const cwd = process.cwd();
	const { env } = options;
	assertUnlinked(cwd, env);
	const project = await loadProject({ configPath, cwd, env });
	const plugin =
		project.plugin(name) ?? project.plugins.find((p) => p.package === name);
	if (!plugin) {
		throw new SlotformError(
			`"${name}" is not configured. Configured: ${project.plugins.map((p) => p.name).join(", ")}.`,
			"PLUGIN_NOT_CONFIGURED",
		);
	}
	const kept = project.plugins.filter((p) => p !== plugin);
	const dependents = requirementDiagnostics(kept);
	if (dependents.length > 0) {
		throw new SlotformError(
			`Cannot remove ${plugin.name}: ${dependents.map((d) => `${d.plugin} ${d.message}`).join("; ")}. Remove those first.`,
			"PLUGIN_HAS_DEPENDENTS",
		);
	}
	resolveProject({
		config: project.config,
		app: project.app,
		plugins: kept,
		cwd,
		env,
	});
	if (plugin.package.startsWith(".")) {
		throw new SlotformError(
			`${plugin.name} is defined in ${plugin.package}; delete its definition and its entry in plugins by hand, then run \`slotform generate\`.`,
			"PLUGIN_LOCAL",
		);
	}
	const source = formattedSource(
		cwd,
		project.config,
		await planConfigEdit(project.config, (ast) =>
			removePluginCall(ast, project.config, plugin.package),
		),
		env,
	);
	const drop = droppedPackages(cwd, [plugin], kept);
	const scaffolds = (await project.graph.entries(cliSlots.initScaffolds))
		.filter((s) => s.plugin === plugin.name)
		.map((s) => s.value.target);
	note(
		[
			`Remove: ${plugin.label} (${plugin.package})`,
			`Edit: ${relative(cwd, project.config)}, package.json`,
			...(drop.length > 0 ? [`Uninstall: ${drop.join(", ")}`] : []),
			"Delete: the files it generated, where they are unedited",
			...(scaffolds.length > 0
				? [`Keep, as yours: ${scaffolds.join(", ")}`]
				: []),
		].join("\n"),
		"Plan",
	);
	if (!options.yes && process.stdin.isTTY === true) {
		if (!(await confirm("Apply this change?"))) throw new CancelledError();
	}

	const change = Change.begin(cwd, `remove ${plugin.name}`);
	try {
		change.write(project.config, source);
		change.write(
			join(cwd, "package.json"),
			packageJsonText(patchedPackageJson(readPackageJson(cwd), { drop })),
		);
		change.install(installRoot(cwd, env), [join(cwd, "package.json")], () =>
			installSlotform(cwd, env),
		);
		regenerateFresh(configPath, cwd, env);
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
	outro(`Removed ${plugin.label}`);
}
