import { spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	readFileSync,
	realpathSync,
	writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { basename, join, relative, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { intro, log, note, outro } from "@clack/prompts";
import { buildGraphFromDiscovered } from "../lib/build-graph.ts";
import { cliSlots } from "../lib/cli-slots.ts";
import { DEFAULT_CONFIG } from "../lib/command-router.ts";
import { loadConfig } from "../lib/config.ts";
import {
	type ChooseRequirement,
	loadInstalledPlugins,
	validateDependencies,
} from "../lib/discovery.ts";
import { SlotformError } from "../lib/errors.ts";
import {
	assertKnownPlugins,
	PLUGIN_NAMES,
	pluginPackage,
} from "../lib/first-party.ts";
import { GENERATED_DIR } from "../lib/generated-dir.ts";
import { slotformWorkspaceRoot } from "../lib/install.ts";
import { TS_MORPH_SPEC } from "../lib/manifest.ts";
import {
	applyScaffold,
	askPrompts,
	DEFAULT_DOMAIN,
	installClosure,
	withOptions,
} from "../lib/plugin-setup.ts";
import { ask, choose, multi } from "../lib/prompt.ts";
import {
	announceCreated,
	patchPackageJson,
	writeIfMissingString,
} from "../lib/scaffold.ts";
import { slotformPluginSpecs } from "../lib/slotform-packages.ts";
import {
	AGENT_INSTRUCTIONS,
	withImport,
} from "../templates/agent-instructions.ts";
import { biomeTemplate } from "../templates/biome.ts";
import { editorconfigTemplate } from "../templates/editorconfig.ts";
import { gitignoreTemplate } from "../templates/gitignore.ts";
import { packageJsonTemplate } from "../templates/package-json.ts";
import { slotformConfigTemplate } from "../templates/slotform-config.ts";
import { tsconfigLayout, tsconfigTemplate } from "../templates/tsconfig.ts";

interface InitOptions {
	plugins?: string[];
	domain?: string;
	yes: boolean;
	force: boolean;
	dirGiven: boolean;
	env: NodeJS.ProcessEnv;
}

export function assertInitTarget(
	dir: string,
	{ dirGiven, force, tty }: { dirGiven: boolean; force: boolean; tty: boolean },
): void {
	if (!dirGiven && !tty) {
		throw new SlotformError(
			"slotform init needs a directory when stdin is not a terminal: `slotform init <dir>`.",
			"INIT_NEEDS_DIR",
		);
	}
	if (
		!force &&
		(existsSync(join(dir, "package.json")) ||
			existsSync(join(dir, DEFAULT_CONFIG)))
	) {
		throw new SlotformError(
			"this directory already has a project; use `slotform add <plugin>` (or pass --force to scaffold into it anyway).",
			"INIT_PROJECT_EXISTS",
		);
	}
}

export async function init(dir: string, options: InitOptions): Promise<void> {
	assertInitTarget(dir, {
		dirGiven: options.dirGiven,
		force: options.force,
		tty: process.stdin.isTTY === true,
	});
	if (!existsSync(dir)) {
		mkdirSync(dir, { recursive: true });
	}

	await run(dir, options);
}

interface Selection {
	plugins: string[];
	appName: string;
	domain: string;
	nonInteractive: boolean;
}

async function run(dir: string, options: InitOptions): Promise<void> {
	intro(`slotform init ${basename(dir)}`);

	const flagDriven =
		options.plugins !== undefined ||
		options.domain !== undefined ||
		options.yes;
	const nonInteractive = flagDriven || !process.stdin.isTTY;

	let picked: string[] = [];
	let appName = basename(dir);
	let domain = options.domain ?? DEFAULT_DOMAIN;

	if (options.plugins !== undefined) {
		assertKnownPlugins(options.plugins);
		picked = options.plugins;
	} else if (!nonInteractive) {
		picked = await multi(
			"Which plugins do you want?",
			PLUGIN_NAMES.map((name) => ({
				label: `${name}  (${pluginPackage(name)})`,
				value: name,
			})),
		);
		appName = await ask("App name", basename(dir));
		domain = await ask("Domain", DEFAULT_DOMAIN);
	}

	const plugins = await installPlugins(
		dir,
		picked,
		options.env,
		nonInteractive ? undefined : chooseRequirement,
	);

	const installedCli = createRequire(join(dir, "package.json")).resolve(
		"@slotform/cli",
	);
	const { scaffold } = (await import(
		new URL("./commands/init.js", pathToFileURL(installedCli)).href
	)) as typeof import("./init.ts");
	await scaffold(
		dir,
		{ plugins, appName, domain, nonInteractive },
		options.env,
	);
}

async function installPlugins(
	dir: string,
	picked: string[],
	env: NodeJS.ProcessEnv,
	pick?: ChooseRequirement,
): Promise<string[]> {
	const manifestPath = join(dir, "package.json");
	const ownsManifest = !existsSync(manifestPath);
	const workspace = slotformWorkspaceRoot(dir) !== null;
	const { plugins, available } = await installClosure({
		dir,
		existing: [],
		picked,
		pick,
		env,
		writeManifest: (plugins) => {
			if (ownsManifest) {
				writeFileSync(
					manifestPath,
					packageJsonTemplate({ name: basename(dir), plugins, workspace }),
				);
			} else {
				patchPackageJson(dir, {
					dependencies: slotformPluginSpecs(plugins),
					devDependencies: { "ts-morph": TS_MORPH_SPEC },
				});
			}
		},
	});
	for (const name of plugins) {
		if (!picked.includes(name)) {
			log.warn(`${name} added automatically (required by your selection).`);
		}
	}
	validateDependencies(available);
	if (ownsManifest) announceCreated(["package.json"]);
	return plugins;
}

export async function scaffold(
	dir: string,
	{ plugins: selectedPlugins, appName, domain, nonInteractive }: Selection,
	env: NodeJS.ProcessEnv,
): Promise<void> {
	const available = await loadInstalledPlugins(selectedPlugins, dir);
	const app = { name: appName, domain };

	const { graph: promptGraph } = buildGraphFromDiscovered({
		discovered: available,
		app,
		cwd: dir,
		env,
	});
	const tsconfigPaths = await promptGraph.resolve(cliSlots.tsconfigPaths);
	const tsconfigTypes = await promptGraph.resolve(cliSlots.tsconfigTypes);

	const baseEntries: Array<[string, string]> = [
		...tsconfigTemplate({
			...tsconfigLayout(selectedPlugins),
			procedurePaths: tsconfigPaths,
			nativeTypes: tsconfigTypes,
		}),
		[".gitignore", gitignoreTemplate()],
	];
	const workspaceRoot = slotformWorkspaceRoot(dir);
	const rootConfig =
		workspaceRoot === null
			? null
			: relative(realpathSync(dir), join(workspaceRoot, "biome.json"))
					.split(sep)
					.join("/");
	baseEntries.push(["biome.json", biomeTemplate({ rootConfig })]);
	if (!workspaceRoot)
		baseEntries.push([".editorconfig", editorconfigTemplate()]);
	const createdBase: string[] = [];
	for (const [path, content] of baseEntries) {
		if (writeIfMissingString(join(dir, path), content)) createdBase.push(path);
	}
	announceCreated(createdBase);
	const written = [...createdBase];
	writeAgentInstructions(dir);

	const pluginAnswers = await askPrompts(
		promptGraph,
		selectedPlugins,
		nonInteractive,
	);

	const configContent = slotformConfigTemplate({
		name: appName,
		domain,
		plugins: selectedPlugins,
		pluginAnswers,
	});
	if (writeIfMissingString(join(dir, DEFAULT_CONFIG), configContent)) {
		announceCreated([DEFAULT_CONFIG]);
		written.push(DEFAULT_CONFIG);
	}

	const { graph: initGraph } = buildGraphFromDiscovered({
		discovered: withOptions(available, pluginAnswers),
		app,
		cwd: dir,
		env,
	});
	written.push(...(await applyScaffold(initGraph, selectedPlugins, dir, env)));

	try {
		const { generateFromConfig } = await import("./generate.ts");
		await generateFromConfig(
			await loadConfig(join(dir, DEFAULT_CONFIG)),
			dir,
			env,
		);
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error);
		log.info(
			"Your scaffolded files were written, but generation did not complete. " +
				"Fix the error above, then run `slotform generate` to finish setup.",
		);
		throw new SlotformError(
			`Failed to generate ${GENERATED_DIR}/ files: ${message}`,
			"INIT_GENERATE_FAILED",
		);
	}

	formatWritten(dir, written, env);

	note("slotform dev", "Next steps");
	outro("Done!");
}

const chooseRequirement: ChooseRequirement = (req, plugin) =>
	choose(`${plugin} requires exactly one of these plugins`, req.oneOf);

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

function writeAgentInstructions(dir: string): void {
	for (const { file, imports } of AGENT_INSTRUCTIONS) {
		const path = join(dir, file);
		const content = withImport(
			existsSync(path) ? readFileSync(path, "utf8") : null,
			imports,
		);
		if (content === null) continue;
		writeFileSync(path, content);
		log.success(`Imported ${imports} in ${file}`);
	}
}
