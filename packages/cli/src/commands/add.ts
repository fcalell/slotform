import { readFileSync } from "node:fs";
import { extname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { log, note, outro } from "@clack/prompts";
import { Change } from "../lib/change.ts";
import { runChild } from "../lib/child.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import {
	appendPluginCall,
	planConfigEdit,
	removePluginCall,
} from "../lib/config-writer.ts";
import { CancelledError, SlotformError } from "../lib/errors.ts";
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
import { type ChooseRequirement, loadProject } from "../lib/project.ts";
import { choose, confirm } from "../lib/prompt.ts";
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

export async function add(
	spec: string,
	configPath: string,
	options: { yes: boolean; env: NodeJS.ProcessEnv },
): Promise<void> {
	const cwd = process.cwd();
	const { env } = options;
	assertUnlinked(cwd, env);
	const current = await loadProject({ configPath, cwd, env });
	const pkg = packageOf(spec);
	if (current.plugins.some((p) => p.package === pkg || p.name === spec)) {
		log.info(`${spec} is already configured.`);
		return;
	}
	await planConfigEdit(current.config, () => undefined);

	const tty = process.stdin.isTTY === true;
	const change = Change.begin(cwd, `add ${spec}`);
	try {
		const selection = await selectPlugins({
			change,
			cwd,
			config: current.config,
			app: current.app,
			existing: current.plugins,
			picked: [pkg],
			choose: tty ? chooseRequirement : null,
			nonInteractive: !tty,
			env,
		});
		const addedNames = selection.added.map((c) => c.plugin.name);
		const kept = selection.project.plugins;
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

		const source = formattedSource(cwd, current.config, edited, env);
		const drop = droppedPackages(cwd, selection.displaced, kept);
		const plan = await planScaffold(selection.project, addedNames, {
			drop,
			previous: new Set(
				(await current.graph.resolve(cliSlots.initScaffolds)).map(
					(s) => s.target,
				),
			),
		});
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
				...planLines(plan),
				...(drop.length > 0 ? [`Uninstall: ${drop.join(", ")}`] : []),
			].join("\n"),
			"Plan",
		);
		if (selection.displaced.length > 0 && !options.yes) {
			if (!tty) {
				throw new SlotformError(
					`Adding ${spec} replaces ${selection.displaced.map((p) => p.name).join(", ")}; pass --yes to replace without a terminal.`,
					"CONFIRMATION_REQUIRED",
				);
			}
			if (!(await confirm("Apply this change?"))) throw new CancelledError();
		}

		applyScaffold(change, plan);
		change.write(current.config, source, before);
		change.install(
			installRoot(cwd, env),
			[join(cwd, "package.json")],
			(write) => installSlotform(cwd, env, write),
		);
		change.generate(() => regenerateFresh(configPath, cwd, env));
		change.commit();
		outro(`Added ${selection.added.map((c) => c.plugin.label).join(", ")}`);
	} catch (error) {
		throw change.abandon(error, env);
	}
}
