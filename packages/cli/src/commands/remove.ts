import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { log, note, outro } from "@clack/prompts";
import { Change } from "../lib/change.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import { planConfigEdit, removePluginCall } from "../lib/config-writer.ts";
import { SlotformError } from "../lib/errors.ts";
import { formattedSource } from "../lib/format.ts";
import { GENERATED_DIR } from "../lib/generated-dir.ts";
import {
	assertUnlinked,
	installRoot,
	installSlotform,
} from "../lib/install.ts";
import { type LedgerOutput, planOutputs } from "../lib/outputs.ts";
import {
	appClosureManifests,
	requiredPeers,
	setupDependencies,
} from "../lib/plugin-dependencies.ts";
import {
	loadProject,
	type Project,
	type ProjectPlugin,
	requirementDiagnostics,
	requirementOptions,
	resolveProject,
} from "../lib/project.ts";
import { approveShown } from "../lib/prompt.ts";
import {
	packageJsonText,
	patchedPackageJson,
	readPackageJson,
} from "../lib/scaffold.ts";
import { regenerateFresh } from "./add.ts";
import { artifactOutputs, reservedOutputs } from "./generate.ts";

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

export async function droppedPackages(
	before: Project,
	after: Project,
	packagesDir = before.root,
): Promise<string[]> {
	const keptPackages = new Set(after.plugins.map((p) => p.package));
	const packages = before.plugins
		.map((p) => p.package)
		.filter((pkg) => !pkg.startsWith(".") && !keptPackages.has(pkg));
	const [prior, next] = await Promise.all([
		setupDependencies(before),
		setupDependencies(after),
	]);
	const priorPeers = requiredPeers(
		before.packages
			.filter((node) => node.required)
			.map((node) => node.manifest),
		{},
	);
	const kept = new Set([
		...keptPackages,
		...Object.keys(next.dependencies),
		...Object.keys(next.devDependencies),
	]);
	const declared = new Set([
		...Object.keys(prior.dependencies),
		...Object.keys(prior.devDependencies),
		...Object.keys(priorPeers),
	]);
	const used = importedByApp(before.root);
	const leaving = [...declared].filter(
		(name) => !kept.has(name) && !used.has(name),
	);
	const remaining = appClosureManifests(
		packagesDir,
		[...keptPackages],
		[...packages, ...leaving],
	);
	const peers = requiredPeers(remaining, {});
	const candidates = [...declared].filter(
		(name) => !kept.has(name) && !Object.hasOwn(peers, name),
	);
	const inUse = candidates.filter((name) => used.has(name));
	if (inUse.length > 0) {
		log.info(`Kept, because your code imports them: ${inUse.join(", ")}`);
	}
	return [...packages, ...candidates.filter((name) => !used.has(name))];
}

function requiresAny(
	plugin: ProjectPlugin,
	others: readonly ProjectPlugin[],
): boolean {
	const names = new Set(others.map((p) => p.name));
	return plugin.requires.some((req) =>
		requirementOptions(req).some((name) => names.has(name)),
	);
}

function refusal(
	removed: readonly ProjectPlugin[],
	kept: readonly ProjectPlugin[],
	dependents: ReturnType<typeof requirementDiagnostics>,
): SlotformError {
	const failing = new Set(dependents.map((d) => d.plugin));
	const mutual = kept.filter(
		(p) => failing.has(p.name) && removed.some((r) => requiresAny(r, [p])),
	);
	const group = [...removed, ...mutual];
	const together =
		mutual.length > 0 &&
		requirementDiagnostics(kept.filter((p) => !mutual.includes(p))).length ===
			0;
	const reason = dependents.map((d) => `${d.plugin} ${d.message}`).join("; ");
	const hint = together
		? ` They require each other: run \`slotform remove ${group.map((p) => p.name).join(" ")}\` to remove them together.`
		: " Remove those first.";
	return new SlotformError(
		`Cannot remove ${removed.map((p) => p.name).join(", ")}: ${reason}.${hint}`,
		"PLUGIN_HAS_DEPENDENTS",
	);
}

export async function remove(
	names: readonly string[],
	configPath: string,
	options: { yes: boolean; env: NodeJS.ProcessEnv },
): Promise<void> {
	const cwd = process.cwd();
	const { env } = options;
	assertUnlinked(cwd, env);
	const project = await loadProject({ configPath, cwd, env });
	const removed = [...new Set(names)].map((name) => {
		const plugin =
			project.plugin(name) ?? project.plugins.find((p) => p.package === name);
		if (!plugin) {
			throw new SlotformError(
				`"${name}" is not configured. Configured: ${project.plugins.map((p) => p.name).join(", ")}.`,
				"PLUGIN_NOT_CONFIGURED",
			);
		}
		return plugin;
	});
	const kept = project.plugins.filter((p) => !removed.includes(p));
	const dependents = requirementDiagnostics(kept);
	if (dependents.length > 0) throw refusal(removed, kept, dependents);
	const after = resolveProject({
		config: project.config,
		app: project.app,
		plugins: kept,
		cwd,
		env,
	});
	for (const plugin of removed) {
		if (plugin.package.startsWith(".")) {
			throw new SlotformError(
				`${plugin.name} is defined in ${plugin.package}; delete its definition and its entry in plugins by hand, then run \`slotform generate\`.`,
				"PLUGIN_LOCAL",
			);
		}
	}
	const before = readFileSync(project.config, "utf8");
	const source = formattedSource(
		cwd,
		project.config,
		await planConfigEdit(project.config, (ast) => {
			for (const plugin of removed) {
				removePluginCall(ast, project.config, plugin.package);
			}
		}),
		env,
	);
	const drop = await droppedPackages(project, after);
	const removedNames = new Set(removed.map((p) => p.name));
	const scaffolds = (await project.graph.entries(cliSlots.initScaffolds))
		.filter((s) => removedNames.has(s.plugin))
		.map((s) => s.value.target);
	const { unplanned } = planOutputs(
		project.root,
		await artifactOutputs(after),
		await reservedOutputs(after),
	);
	const late = new Set(
		(await after.graph.entries(cliSlots.postWrite)).map((e) => e.plugin),
	);
	const inState = (state: LedgerOutput["state"]) =>
		unplanned
			.filter((o) => o.state === state && !late.has(o.plugin))
			.map((o) => o.path);
	const deleted = inState("owned");
	const edited = inState("edited");
	note(
		[
			`Remove: ${removed.map((p) => `${p.label} (${p.package})`).join(", ")}`,
			`Edit: ${relative(cwd, project.config)}, package.json`,
			...(drop.length > 0 ? [`Uninstall: ${drop.join(", ")}`] : []),
			...(deleted.length > 0 ? [`Delete: ${deleted.join(", ")}`] : []),
			...(edited.length > 0
				? [`Keep, since you edited them: ${edited.join(", ")}`]
				: []),
			...(scaffolds.length > 0
				? [`Keep, as yours: ${scaffolds.join(", ")}`]
				: []),
		].join("\n"),
		"Plan",
	);
	await approveShown("Apply this change?", {
		yes: options.yes,
		unattended: `Removing ${removed.map((p) => p.name).join(", ")} deletes its generated files and uninstalls packages; pass --yes to remove without a terminal.`,
	});

	const change = Change.begin(
		cwd,
		`remove ${removed.map((p) => p.name).join(" ")}`,
	);
	try {
		change.write(project.config, source, before);
		change.write(
			join(cwd, "package.json"),
			packageJsonText(patchedPackageJson(readPackageJson(cwd), { drop })),
		);
		change.install(
			installRoot(cwd, env),
			[join(cwd, "package.json")],
			(write) => installSlotform(cwd, env, write),
		);
		change.generate(cwd, () => regenerateFresh(configPath, cwd, env));
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
	outro(`Removed ${removed.map((p) => p.label).join(", ")}`);
}
