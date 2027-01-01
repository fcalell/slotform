#!/usr/bin/env node
import { resolve } from "node:path";
import { type ParseArgsOptionDescriptor, parseArgs } from "node:util";
import { log } from "@clack/prompts";
import {
	DEFAULT_CONFIG,
	findPluginCommand,
	flagList,
	GLOBAL_OPTIONS,
	parseCommandFlags,
} from "./lib/command-router.ts";
import { CancelledError, SlotformError } from "./lib/errors.ts";
import { GENERATED_DIR } from "./lib/generated-dir.ts";

interface CoreCommand {
	usage: string;
	summary: string;
	help?: string;
	options?: Record<string, ParseArgsOptionDescriptor>;
	positionals: { min: number; max: number };
	run(args: { positionals: string[]; values: Values }): Promise<void>;
}

type Values = Record<string, string | boolean | undefined>;

const env = process.env;
const argv = process.argv.slice(2);
const words = parseArgs({
	args: argv,
	strict: false,
	allowPositionals: true,
	options: GLOBAL_OPTIONS,
}).positionals;
const command = words[0];

const string = (value: unknown) =>
	typeof value === "string" ? value : undefined;
const configOf = (values: Values) => string(values.config) ?? DEFAULT_CONFIG;
const yes = { yes: { type: "boolean", short: "y" } } as const;

const PLUGIN_USAGE =
	"slotform plugin init <name> [--package <npm-name>] [--dir <path>]";

const COMMANDS: Record<string, CoreCommand> = {
	init: {
		usage: "slotform init [dir] [--plugins <csv>] [--name <n>] [--domain <d>]",
		summary: "Scaffold a new project",
		help: "Scaffold a new project in [dir]. Without a terminal, [dir] and --plugins are required.",
		options: {
			plugins: { type: "string" },
			name: { type: "string" },
			domain: { type: "string" },
		},
		positionals: { min: 0, max: 1 },
		run: async ({ positionals: [dir], values }) => {
			const { init } = await import("./commands/init.ts");
			await init(dir ? resolve(dir) : process.cwd(), {
				plugins: string(values.plugins)
					?.split(",")
					.map((s) => s.trim())
					.filter((s) => s.length > 0),
				name: string(values.name),
				domain: string(values.domain),
				dirGiven: dir !== undefined,
				env,
			});
		},
	},
	add: {
		usage: "slotform add <plugin> [-y]",
		summary: "Add a plugin",
		help: "Add a plugin by name (react) or package (@acme/slotform-plugin). Shows the plan and asks before it\n  changes the project; -y applies the plan without asking.",
		options: yes,
		positionals: { min: 1, max: 1 },
		run: async ({ positionals: [name = ""], values }) => {
			const { add } = await import("./commands/add.ts");
			await add(name, configOf(values), { yes: values.yes === true, env });
		},
	},
	remove: {
		usage: "slotform remove <plugin...> [-y]",
		summary: "Remove plugins",
		help: "Remove one or more plugins, checking requirements against what stays. Deletes only the files it generated and you left unedited;\n  scaffolded files stay yours. -y applies the plan without asking.",
		options: yes,
		positionals: { min: 1, max: 64 },
		run: async ({ positionals, values }) => {
			const { remove } = await import("./commands/remove.ts");
			await remove(positionals, configOf(values), {
				yes: values.yes === true,
				env,
			});
		},
	},
	generate: {
		usage: "slotform generate [--adopt]",
		summary: `Generate ${GENERATED_DIR}/ files`,
		help: "Generate the project's outputs. --adopt lets a plugin replace a file it did not\n  generate or that was edited since; without it such a file stops generation.",
		options: { adopt: { type: "boolean" } },
		positionals: { min: 0, max: 0 },
		run: async ({ values }) => {
			const { generate } = await import("./commands/generate.ts");
			await generate(configOf(values), env, { adopt: values.adopt === true });
		},
	},
	inspect: {
		usage: "slotform inspect",
		summary: "Show the resolved project, its owners and outputs",
		help: "Resolve the project and show its plugins, integrations, the files the app owns,\n  the dependencies the plugins declare and the state of every generated output.\n  Writes nothing.",
		positionals: { min: 0, max: 0 },
		run: async ({ values }) => {
			const { inspect } = await import("./commands/inspect.ts");
			await inspect(configOf(values), env);
		},
	},
	recover: {
		usage: "slotform recover [--keep | --force]",
		summary: "Undo an interrupted add, remove, init, link or unlink",
		help: "Restore files and dependencies. --keep retains conflicting edits. Keeping dependency\n  edits may update the lockfile unless you kept the lockfile itself. If installation fails,\n  fix the cause and retry without flags. --force restores all originals for the pending\n  change, discarding even edits previously kept.",
		options: { keep: { type: "boolean" }, force: { type: "boolean" } },
		positionals: { min: 0, max: 0 },
		run: async ({ values }) => {
			const { recover } = await import("./lib/change.ts");
			if (values.keep === true && values.force === true) {
				throw new SlotformError(
					"slotform recover takes --keep or --force, not both.",
					"USAGE",
				);
			}
			await recover(
				process.cwd(),
				env,
				values.force === true
					? "restore"
					: values.keep === true
						? "keep"
						: "report",
			);
		},
	},
	dev: {
		usage: "slotform dev",
		summary: "Start development",
		positionals: { min: 0, max: 0 },
		run: async ({ values }) => {
			const { dev } = await import("./commands/dev.ts");
			await dev({ config: configOf(values), env });
		},
	},
	build: {
		usage: "slotform build",
		summary: "Build for production",
		positionals: { min: 0, max: 0 },
		run: async ({ values }) => {
			const { build } = await import("./commands/build.ts");
			await build(configOf(values), env);
		},
	},
	deploy: {
		usage: "slotform deploy [--env <environment>] [--yes]",
		summary: "Deploy to production or a named environment",
		help: "Deploy to production, or with --env to that environment's [env.<name>] tables.\n  Without a terminal, --yes is required.",
		options: { env: { type: "string" }, ...yes },
		positionals: { min: 0, max: 0 },
		run: async ({ values }) => {
			const { deploy } = await import("./commands/deploy.ts");
			await deploy({
				config: configOf(values),
				env,
				environment: string(values.env) ?? null,
				yes: values.yes === true,
			});
		},
	},
	link: {
		usage: "slotform link <checkout>",
		summary: "Install Slotform from a checkout",
		help: "Build from a checkout and follow changes during development. Release builds use the locked installation.",
		positionals: { min: 1, max: 1 },
		run: async ({ positionals: [checkout = ""] }) => {
			const { link } = await import("./commands/link.ts");
			await link(process.cwd(), resolve(checkout), env);
		},
	},
	unlink: {
		usage: "slotform unlink",
		summary: "Restore the original installation",
		help: "Disconnect development from the checkout and restore the original dependencies.",
		positionals: { min: 0, max: 0 },
		run: async () => {
			const { unlink } = await import("./commands/link.ts");
			unlink(process.cwd(), env);
		},
	},
	plugin: {
		usage: PLUGIN_USAGE,
		summary: "Scaffold a third-party plugin skeleton",
		options: { package: { type: "string" }, dir: { type: "string" } },
		positionals: { min: 2, max: 2 },
		run: async ({ positionals: [verb, name = ""], values }) => {
			if (verb !== "init") {
				throw new SlotformError(
					`Unknown plugin command "${verb}". Usage: ${PLUGIN_USAGE}`,
					"USAGE",
				);
			}
			const { initPlugin } = await import("./commands/plugin.ts");
			await initPlugin({
				name,
				package: string(values.package),
				dir: string(values.dir),
				env,
			});
		},
	},
};

const COLUMN = 40;
const USAGE = `Usage:
${Object.values(COMMANDS)
	.map(({ usage, summary }) => {
		const line = `  ${usage}`;
		return line.length < COLUMN
			? line.padEnd(COLUMN) + summary
			: `${line}\n${" ".repeat(COLUMN)}${summary}`;
	})
	.join("\n")}

Flags: -h/--help, --config <path>, --debug (stack traces)`;

function usage(): never {
	log.info(USAGE);
	process.exit(EXIT.usage);
}

function parseCore(core: CoreCommand): {
	positionals: string[];
	values: Values;
} {
	let parsed: ReturnType<typeof parseArgs>;
	try {
		parsed = parseArgs({
			args: argv,
			allowPositionals: true,
			strict: true,
			options: { ...GLOBAL_OPTIONS, ...core.options },
		});
	} catch (error) {
		throw new SlotformError(
			`${error instanceof Error ? error.message : String(error)}\nUsage: ${core.usage}`,
			"USAGE",
		);
	}
	const positionals = parsed.positionals.slice(1);
	if (
		positionals.length < core.positionals.min ||
		positionals.length > core.positionals.max
	) {
		throw new SlotformError(`Usage: ${core.usage}`, "USAGE");
	}
	return { positionals, values: parsed.values as Values };
}

const help = argv.includes("--help") || argv.includes("-h");

async function main(): Promise<void> {
	if (!command) {
		if (help) {
			log.info(USAGE);
			return;
		}
		usage();
	}

	const watching =
		command === "dev" ||
		(command === "screens" && words[1] === "serve" && argv.includes("--watch"));
	const release = command === "build" || command === "deploy";
	const child =
		watching &&
		process.send &&
		env.SLOTFORM_LINK_PARENT === String(process.ppid);
	if (child)
		process.once("disconnect", () => process.kill(process.pid, "SIGTERM"));
	if (!help && (watching || release) && !child) {
		const { workspaceRoot } = await import("./lib/install.ts");
		const { installation } = await import("./lib/link-install.ts");
		const root = workspaceRoot(process.cwd());
		const info = installation(root);
		if (info) {
			if (release) {
				const { linkedRelease } = await import("./lib/link-release.ts");
				return linkedRelease(root, argv, env);
			}
			const { linkedSession } = await import("./lib/link-session.ts");
			return linkedSession(root, info, argv, env);
		}
	}
	const core = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
	if (core) {
		if (help) {
			log.info(`Usage:\n  ${core.usage}\n  ${core.help ?? core.summary}`);
			return;
		}
		await core.run(parseCore(core));
		return;
	}

	const commandName = words[1];
	const configPath = configOf(
		parseArgs({ args: argv, strict: false, options: GLOBAL_OPTIONS })
			.values as Values,
	);

	const { loadProject } = await import("./lib/project.ts");
	const { generateProject } = await import("./commands/generate.ts");
	const { createLogContext, createPromptContext } = await import(
		"./lib/prompt.ts"
	);

	const cwd = process.cwd();
	const project = await loadProject({ configPath, cwd, env });
	if (!commandName) {
		const owner = project.plugin(command);
		if (!owner) usage();
		const lines = Object.entries(owner.cli.commands).map(
			([name, cmd]) =>
				`  slotform ${command} ${name}`.padEnd(COLUMN) + cmd.description,
		);
		log.info(
			lines.length > 0
				? `Usage:\n${lines.join("\n")}`
				: `${command} has no commands.`,
		);
		if (!help) process.exit(EXIT.usage);
		return;
	}
	const match = findPluginCommand(
		project.plugins.map((p) => p.cli),
		command,
		commandName,
	);
	if (!match) {
		log.error(`Unknown command: slotform ${command} ${commandName}`);
		usage();
	}

	if (help) {
		log.info(
			`Usage:\n  slotform ${command} ${commandName}\n  ${match.command.description}\n  Flags: ${flagList(match.command)}`,
		);
		return;
	}

	const flags = parseCommandFlags(match.command, argv);
	await match.command.handler(
		{
			options: project.plugin(command)?.options ?? {},
			cwd,
			env,
			project,
			resolve: project.graph.resolve,
			generate: async () => {
				await generateProject(project);
			},
			log: createLogContext(),
			prompt: createPromptContext({ nonInteractive: !process.stdin.isTTY }),
		},
		flags,
	);
}

const EXIT = { failure: 1, usage: 2, cancelled: 130 } as const;

try {
	await main();
} catch (error) {
	const flag = env.SLOTFORM_DEBUG;
	const debug =
		argv.includes("--debug") || (!!flag && flag !== "0" && flag !== "false");
	if (error instanceof Error) {
		log.error(debug ? (error.stack ?? error.message) : error.message);
	} else {
		log.error(String(error));
	}
	process.exit(
		error instanceof CancelledError
			? EXIT.cancelled
			: error instanceof SlotformError && error.code === "USAGE"
				? EXIT.usage
				: EXIT.failure,
	);
}
