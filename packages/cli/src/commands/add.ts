import { readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { log, note, outro } from "@clack/prompts";
import { assertSettled, Change } from "../lib/change.ts";
import { runChild } from "../lib/child.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import {
	appendPluginCall,
	planConfigEdit,
	removePluginCall,
} from "../lib/config-writer.ts";
import { SlotformError } from "../lib/errors.ts";
import { formattedSource } from "../lib/format.ts";
import {
	assertUnlinked,
	installRoot,
	installSlotform,
} from "../lib/install.ts";
import {
	applyScaffold,
	packageOf,
	planLines,
	planScaffold,
	selectPlugins,
} from "../lib/plugin-setup.ts";
import {
	type ChooseRequirement,
	loadProject,
	type Project,
} from "../lib/project.ts";
import { approveShown, choose } from "../lib/prompt.ts";
import { stagePackages } from "../lib/stage.ts";
import { droppedPackages } from "./remove.ts";

export function regenerateFresh(
	configPath: string,
	cwd: string,
	env: NodeJS.ProcessEnv,
): void {
	const here = import.meta.url;
	const entry = fileURLToPath(new URL(`../cli${extname(here)}`, here));
	const run = runChild(
		process.execPath,
		[entry, "generate", "--config", configPath],
		{ cwd, env, stdio: "inherit" },
	);
	if (!run.ok) {
		throw new SlotformError(
			`Generation of the changed project failed (${run.ending}).`,
			"GENERATE_FAILED",
		);
	}
}

export const chooseRequirement: ChooseRequirement = (req, plugin) =>
	choose(`${plugin} requires exactly one of these plugins`, req.oneOf);

async function planAddition(current: Project, pkg: string) {
	const { root: cwd, env } = current;
	await planConfigEdit(current.config, () => undefined);
	const tty = process.stdin.isTTY === true;
	const stage = stagePackages(current);
	try {
		const selection = await selectPlugins({
			source: stage,
			cwd,
			config: current.config,
			app: current.app,
			existing: current.plugins,
			picked: [pkg],
			choose: tty ? chooseRequirement : null,
			nonInteractive: !tty,
			env,
		});
		const before = readFileSync(current.config, "utf8");
		const edited = await planConfigEdit(
			current.config,
			(ast) => {
				for (const plugin of selection.displaced) {
					removePluginCall(ast, current.config, plugin.package);
				}
				for (const candidate of selection.added) {
					appendPluginCall(ast, current.config, {
						from: candidate.plugin.package,
						imported: candidate.imported,
						options: candidate.answers,
					});
				}
			},
			selection.amended.map(({ plugin, answers }) => ({
				pkg: plugin.package,
				options: answers,
			})),
		);
		const drop = droppedPackages(
			cwd,
			selection.displaced,
			selection.project.plugins,
			stage.dir,
		);
		const scaffold = await planScaffold(
			selection.project,
			selection.added.map((c) => c.plugin.name),
			{
				drop,
				previous: new Set(
					(await current.graph.resolve(cliSlots.initScaffolds)).map(
						(s) => s.target,
					),
				),
				packagesDir: stage.dir,
			},
		);
		return {
			selection,
			drop,
			scaffold,
			config: {
				before,
				content: formattedSource(cwd, current.config, edited, env),
			},
		};
	} finally {
		stage.remove();
	}
}

export async function add(
	spec: string,
	configPath: string,
	options: { yes: boolean; env: NodeJS.ProcessEnv },
): Promise<void> {
	const cwd = process.cwd();
	const { env } = options;
	assertUnlinked(cwd, env);
	assertSettled(cwd);
	const current = await loadProject({ configPath, cwd, env });
	const pkg = packageOf(spec);
	if (current.plugins.some((p) => p.package === pkg || p.name === spec)) {
		log.info(`${spec} is already configured.`);
		return;
	}

	log.info(`Reading ${pkg} in a temporary directory`);
	const { selection, drop, scaffold, config } = await planAddition(
		current,
		pkg,
	);
	note(
		[
			`Add: ${selection.added.map((c) => `${c.plugin.label} (${c.plugin.package})`).join(", ")}`,
			...(selection.displaced.length > 0
				? [
						`Replace: ${selection.displaced.map((p) => p.name).join(", ")}; their scaffolded files stay yours`,
					]
				: []),
			...selection.amended.map(
				({ plugin, answers }) =>
					`Change: ${plugin.label} (${Object.entries(answers)
						.map(([key, value]) => `${key}: ${JSON.stringify(value)}`)
						.join(", ")})`,
			),
			`Edit: ${relative(cwd, current.config)}, package.json`,
			...planLines(scaffold),
			...(drop.length > 0 ? [`Uninstall: ${drop.join(", ")}`] : []),
		].join("\n"),
		"Plan",
	);
	await approveShown("Apply this change?", {
		yes: options.yes,
		unattended: `Adding ${spec} installs packages and changes the project; pass --yes to add without a terminal.`,
	});

	const change = Change.begin(cwd, `add ${spec}`);
	try {
		applyScaffold(change, scaffold);
		change.write(current.config, config.content, config.before);
		change.install(
			installRoot(cwd, env),
			[join(cwd, "package.json")],
			(write) => installSlotform(cwd, env, write),
		);
		change.generate(() => regenerateFresh(configPath, cwd, env));
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
	outro(`Added ${selection.added.map((c) => c.plugin.label).join(", ")}`);
}
