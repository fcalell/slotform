import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { basename, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { intro, log, note, outro } from "@clack/prompts";
import { Change } from "../lib/change.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import { DEFAULT_CONFIG } from "../lib/command-router.ts";
import { SlotformError } from "../lib/errors.ts";
import { PLUGIN_NAMES, pluginPackage } from "../lib/first-party.ts";
import {
	installRoot,
	installSlotform,
	slotformWorkspaceRoot,
	writeMemberManifest,
} from "../lib/install.ts";
import { cliManifest } from "../lib/manifest.ts";
import {
	applyScaffold,
	DEFAULT_DOMAIN,
	selectPlugins,
} from "../lib/plugin-setup.ts";
import {
	candidatePlugin,
	loadPluginPackage,
	resolveProject,
} from "../lib/project.ts";
import { ask, multi } from "../lib/prompt.ts";
import { biomeTemplate } from "../templates/biome.ts";
import { claudeMdTemplate } from "../templates/claude-md.ts";
import { editorconfigTemplate } from "../templates/editorconfig.ts";
import { gitignoreTemplate } from "../templates/gitignore.ts";
import { packageJsonTemplate } from "../templates/package-json.ts";
import {
	type ConfigEntry,
	slotformConfigTemplate,
} from "../templates/slotform-config.ts";
import { tsconfigLayout, tsconfigTemplate } from "../templates/tsconfig.ts";
import { chooseRequirement, regenerateFresh } from "./add.ts";

interface InitOptions {
	plugins?: string[];
	domain?: string;
	name?: string;
	dirGiven: boolean;
	env: NodeJS.ProcessEnv;
}

export async function init(dir: string, options: InitOptions): Promise<void> {
	const tty = process.stdin.isTTY === true;
	if (!options.dirGiven && !tty) {
		throw new SlotformError(
			"slotform init needs a directory when stdin is not a terminal: `slotform init <dir>`.",
			"INIT_NEEDS_DIR",
		);
	}
	if (existsSync(join(dir, DEFAULT_CONFIG))) {
		throw new SlotformError(
			`${join(dir, DEFAULT_CONFIG)} already exists; change that project with \`slotform add <plugin>\`.`,
			"INIT_PROJECT_EXISTS",
		);
	}
	if (!tty && options.plugins === undefined) {
		throw new SlotformError(
			"Without a terminal, init needs its plugins: `slotform init <dir> --plugins <csv>`.",
			"INIT_NEEDS_PLUGINS",
		);
	}
	intro(`slotform init ${basename(dir)}`);
	const picked =
		options.plugins ??
		(await multi(
			"Which plugins do you want?",
			PLUGIN_NAMES.map((name) => ({
				label: `${name}  (${pluginPackage(name)})`,
				value: name as string,
			})),
		));
	const appName =
		options.name ??
		(tty ? await ask("App name", basename(dir)) : basename(dir));
	const domain =
		options.domain ??
		(tty ? await ask("Domain", DEFAULT_DOMAIN) : DEFAULT_DOMAIN);

	mkdirSync(dir, { recursive: true });
	const change = Change.begin(dir, "init");
	try {
		const manifestPath = join(dir, "package.json");
		if (!existsSync(manifestPath)) {
			writeMemberManifest(
				dir,
				options.env,
				(workspace) => packageJsonTemplate({ name: basename(dir), workspace }),
				(path, content) => change.write(path, content),
			);
		}
		const selection = await selectPlugins({
			change,
			cwd: dir,
			config: join(dir, DEFAULT_CONFIG),
			app: { name: appName, domain },
			existing: [],
			picked,
			choose: tty ? chooseRequirement : null,
			nonInteractive: !tty,
			env: options.env,
		});
		const entries: ConfigEntry[] = selection.project.plugins.map((p) => {
			const candidate = selection.added.find((c) => c.plugin.name === p.name);
			return {
				package: p.package,
				imported: candidate?.imported ?? p.name,
				answers: candidate?.answers ?? {},
			};
		});
		change.commit();
		const installedCli = createRequire(manifestPath).resolve("@slotform/cli");
		const installed = (await import(
			new URL("./commands/init.js", pathToFileURL(installedCli)).href
		)) as typeof import("./init.ts");
		await installed.scaffold(
			dir,
			{ name: appName, domain, plugins: entries, cli: cliManifest.version },
			options.env,
		);
	} catch (error) {
		throw change.settled ? error : change.abandon(error, options.env);
	}
	note("slotform dev", "Next steps");
	outro("Done!");
}

export async function scaffold(
	dir: string,
	selection: {
		name: string;
		domain: string;
		plugins: readonly ConfigEntry[];
		cli: string;
	},
	env: NodeJS.ProcessEnv,
): Promise<void> {
	if (selection.cli !== cliManifest.version) {
		log.warn(
			`The app installs @slotform/cli ${cliManifest.version}; it scaffolds instead of ${selection.cli}.`,
		);
	}
	const plugins = await Promise.all(
		selection.plugins.map(async (entry) =>
			candidatePlugin(
				(await loadPluginPackage(entry.package, dir)).cli,
				entry.answers,
			),
		),
	);
	const configPath = join(dir, DEFAULT_CONFIG);
	const project = resolveProject({
		config: configPath,
		app: { name: selection.name, domain: selection.domain },
		plugins,
		cwd: dir,
		env,
	});
	const names = project.plugins.map((p) => p.name);
	const change = Change.begin(dir, "init scaffold");
	try {
		const workspaceRoot = slotformWorkspaceRoot(dir, env);
		const base: Array<[string, string]> = [
			...tsconfigTemplate({
				...tsconfigLayout(names),
				procedurePaths: await project.graph.resolve(cliSlots.tsconfigPaths),
				nativeTypes: await project.graph.resolve(cliSlots.tsconfigTypes),
			}),
			[".gitignore", gitignoreTemplate()],
			[
				"biome.json",
				biomeTemplate({
					rootConfig:
						workspaceRoot === null
							? null
							: relative(realpathSync(dir), join(workspaceRoot, "biome.json"))
									.split(sep)
									.join("/"),
				}),
			],
			...(workspaceRoot
				? []
				: [[".editorconfig", editorconfigTemplate()] as [string, string]]),
			[
				DEFAULT_CONFIG,
				slotformConfigTemplate({
					name: selection.name,
					domain: selection.domain,
					plugins: selection.plugins,
				}),
			],
		];
		const written = base
			.filter(([path, content]) => change.create(join(dir, path), content))
			.map(([path]) => path);
		const claude = claudeMdTemplate(
			existsSync(join(dir, "CLAUDE.md"))
				? readFileSync(join(dir, "CLAUDE.md"), "utf8")
				: null,
		);
		if (claude !== null) change.write(join(dir, "CLAUDE.md"), claude);
		written.push(...(await applyScaffold(change, project, names)));
		if (written.length > 0) log.success(`Created: ${written.join(", ")}`);
		change.install(installRoot(dir, env), [join(dir, "package.json")], () =>
			installSlotform(dir, env),
		);
		regenerateFresh(DEFAULT_CONFIG, dir, env);
		formatWritten(dir, written, env);
		change.commit();
	} catch (error) {
		throw change.abandon(error, env);
	}
}

function formatWritten(
	dir: string,
	files: string[],
	env: NodeJS.ProcessEnv,
): void {
	if (files.length === 0) return;
	const result = spawnSync(
		"pnpm",
		[
			"exec",
			"biome",
			"check",
			"--write",
			"--files-ignore-unknown=true",
			"--no-errors-on-unmatched",
			...files,
		],
		{ cwd: dir, stdio: "inherit", env },
	);
	if (result.status !== 0) {
		throw new SlotformError(
			`biome check failed on the scaffold (exit ${result.status ?? "signal"}).`,
			"INIT_FORMAT_FAILED",
		);
	}
}
