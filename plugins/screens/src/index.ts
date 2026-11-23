import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { api } from "@slotform/api";
import { GENERATED_DIR, plugin, slot } from "@slotform/cli";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { react } from "@slotform/react";
import { vite } from "@slotform/vite";
import { startBrowser, stopBrowser } from "./node/browser.ts";
import { findChrome } from "./node/chrome.ts";
import {
	FIXTURES,
	renderScreensConfig,
	renderStorybookMain,
	renderVitestConfig,
} from "./node/config.ts";
import { drive } from "./node/drive.ts";
import { exitFailure } from "./node/exit.ts";
import {
	STORYBOOK_DIR,
	TEST_STORYBOOK_DIR,
	VITE_CONFIG,
	VITEST_CONFIG,
} from "./node/files.ts";
import { SCREEN_STATES } from "./node/screens.ts";
import {
	globalExcludes,
	parseShots,
	parseWidths,
	type RunSelection,
	selectionEnv,
	selectScreens,
	shotsSince,
	stateExcludes,
} from "./node/select.ts";
import { serve } from "./node/serve.ts";
import { DEFAULT_WIDTHS, shoot } from "./node/shoot.ts";
import {
	listScreens,
	STORIES_DIR,
	storyPath,
	syncStories,
} from "./node/stories.ts";
import type {
	PreviewGlobal,
	ServeEnv,
	ServeStep,
	ServeTarget,
} from "./types.ts";
import { HEIGHT, SHOT_MAX_HEIGHT, WIDTHS } from "./widths.ts";

const SOURCE = "screens";

// Handler modules: docs/architecture/slot-catalog.md, "`screens.slots.*` (the `screens` plugin)".
const handlerModules = slot.list<string>({
	source: SOURCE,
	name: "handlerModules",
	sortBy: (a, b) => a.localeCompare(b),
});

// Fixture modules: docs/architecture/slot-catalog.md, "`screens.slots.*` (the `screens` plugin)".
const fixtureModules = slot.list<string>({
	source: SOURCE,
	name: "fixtureModules",
	sortBy: (a, b) => a.localeCompare(b),
});

// Toolbar globals: docs/architecture/slot-catalog.md, "`screens.slots.*` (the `screens` plugin)".
const previewGlobals = slot.list<PreviewGlobal>({
	source: SOURCE,
	name: "previewGlobals",
	sortBy: (a, b) => a.name.localeCompare(b.name),
});

// What `slotform screens serve` runs on: docs/architecture/slot-catalog.md, "`screens.slots.*` (the `screens` plugin)".
const serveSteps = slot.list<ServeStep>({
	source: SOURCE,
	name: "serveSteps",
	sortBy: (a, b) => a.name.localeCompare(b.name),
	uniqueBy: (step) => step.name,
});

const serveEnv = slot.list<ServeEnv>({
	source: SOURCE,
	name: "serveEnv",
});

// Serve controls: docs/architecture/slot-catalog.md, "`screens.slots.*` (the `screens` plugin)".
const serveControls = slot.list<string>({
	source: SOURCE,
	name: "serveControls",
});

const serveTargets = slot.list<ServeTarget>({
	source: SOURCE,
	name: "serveTargets",
	uniqueBy: (target) => target.name,
});

const viteConfig = slot.derived({
	source: SOURCE,
	name: "viteConfig",
	inputs: {
		configImports: vite.slots.configImports,
		pluginCalls: vite.slots.pluginCalls,
		resolveAliases: vite.slots.resolveAliases,
		resolveDedupe: vite.slots.resolveDedupe,
		optimizeExclude: vite.slots.optimizeExclude,
		devServerPort: vite.slots.devServerPort,
		outDir: vite.slots.outDir,
		serverProxy: vite.slots.serverProxy,
		fsAllow: vite.slots.fsAllow,
		watchIgnored: vite.slots.watchIgnored,
		clientHeaders: vite.slots.clientHeaders,
		routesDir: react.slots.routesDir,
		routerOptions: react.slots.routerOptions,
		entryImports: react.slots.entryImports,
		routerBindings: react.slots.routerBindings,
		prefixes: api.slots.routePrefixes,
		rpcPrefix: api.slots.rpcPrefix,
		handlerModules,
		fixtureModules,
		previewGlobals,
	},
	compute: (inp): string | null => {
		const { outDir, routesDir, routerOptions } = inp;
		if (outDir === null || routesDir === null || routerOptions === null)
			return null;
		return renderScreensConfig({ ...inp, outDir, routesDir, routerOptions });
	},
});

const storybookMain = slot.derived({
	source: SOURCE,
	name: "storybookMain",
	inputs: { routesDir: react.slots.routesDir },
	compute: (inp): string | null =>
		inp.routesDir === null ? null : renderStorybookMain({ checks: false }),
});

// `.slotform/screens-test/main.ts`: the same Storybook config with the checks,
// which only the test run loads.
const testMain = slot.derived({
	source: SOURCE,
	name: "testMain",
	inputs: { routesDir: react.slots.routesDir },
	compute: (inp): string | null =>
		inp.routesDir === null ? null : renderStorybookMain({ checks: true }),
});

// `.slotform/screens.vitest.config.ts`: the test run's config, which extends
// `viteConfig`'s file, so the host is the one the workbench serves.
const vitestConfig = slot.derived({
	source: SOURCE,
	name: "vitestConfig",
	inputs: { viteConfig },
	compute: (inp): string | null =>
		inp.viteConfig === null ? null : renderVitestConfig(),
});

// A package's bin, from the app's own copy of the package: the one its
// generated config and Storybook config resolve their plugins beside.
function binOf(cwd: string, name: string): string {
	const manifest = createRequire(join(cwd, "package.json")).resolve(
		`${name}/package.json`,
	);
	// The manifest is the package's own: only `bin` is read.
	const { bin } = JSON.parse(readFileSync(manifest, "utf8")) as {
		bin?: Record<string, string>;
	};
	const file = bin?.[name];
	if (!file) throw new Error(`${name} declares no bin named ${name}`);
	return join(dirname(manifest), file);
}

// Runs a Node script in the app and resolves when it exits cleanly. A signal
// the CLI receives goes on to the script, which closes its browser contexts.
async function run(
	cwd: string,
	label: string,
	script: string,
	args: string[],
	env: NodeJS.ProcessEnv,
): Promise<void> {
	const child = spawn(process.execPath, [script, ...args], {
		cwd,
		stdio: "inherit",
		env,
	});
	const forward = (signal: NodeJS.Signals) => child.kill(signal);
	process.on("SIGINT", forward);
	process.on("SIGTERM", forward);
	try {
		await new Promise<void>((resolve, reject) => {
			child.on("error", reject);
			child.on("close", (code, signal) => {
				const failure = exitFailure(label, code, signal);
				if (failure === null) resolve();
				else reject(new Error(failure));
			});
		});
	} finally {
		process.off("SIGINT", forward);
		process.off("SIGTERM", forward);
	}
}

export const screens = plugin("screens", {
	label: "Screens",

	requires: ["react", "api"],

	guide: [
		{
			page: "screens",
			trigger:
				"Designing or changing a web screen, or checking its data, loading, error, empty and not-found states before calling it done (`slotform screens dev`)",
		},
		{
			page: "fixtures",
			trigger:
				"Writing or changing `src/app/fixtures.ts`, or a story fails on an unanswered call, a missing param or an error in the data state",
		},
		{
			page: "test-run",
			trigger:
				"Running `slotform screens test`, choosing its flags, or fixing a finding of the render walk",
		},
		{
			page: "read-checks",
			trigger:
				"A Loading story fails on a shift, or a test-run finding starts `with <procedure> failed:`",
		},
		{
			page: "shots",
			trigger:
				"Saving shots for a critic, opening a popup in a run, or shooting or driving a live app (`slotform screens shoot`, `slotform screens drive`)",
		},
		{
			page: "seeded-server",
			trigger:
				"A screen needs what the real server makes of its data or acts: running `slotform screens serve` or writing `src/app/seed.ts`",
		},
	],

	// The host's optional peers: docs/architecture/plugins/screens.md, "Dependencies".
	devDependencies: {
		"@storybook/addon-a11y": "^10.6.7",
		"@storybook/addon-vitest": "^10.6.7",
		"@storybook/react-vite": "^10.6.7",
		"@vitest/browser": "^5.0.3",
		msw: "^3.0.6",
		"msw-storybook-addon": "^3.0.3",
		storybook: "^10.6.7",
		vitest: "^5.0.3",
	},

	gitignore: [STORIES_DIR],

	slots: {
		handlerModules,
		fixtureModules,
		serveSteps,
		serveEnv,
		serveControls,
		serveTargets,
		previewGlobals,
		viteConfig,
		storybookMain,
		testMain,
		vitestConfig,
	},

	contributes: (self) => [
		emitArtifact(`${GENERATED_DIR}/${VITE_CONFIG}`, self.slots.viteConfig),
		emitArtifact(
			`${GENERATED_DIR}/${STORYBOOK_DIR}/main.ts`,
			self.slots.storybookMain,
		),
		emitArtifact(
			`${GENERATED_DIR}/${TEST_STORYBOOK_DIR}/main.ts`,
			self.slots.testMain,
		),
		emitArtifact(`${GENERATED_DIR}/${VITEST_CONFIG}`, self.slots.vitestConfig),

		cliSlots.postWrite.contribute(async (ctx) => {
			const dir = await ctx.resolve(react.slots.routesDir);
			if (dir === null) return undefined;
			const previewGlobals = await ctx.resolve(self.slots.previewGlobals);
			return () =>
				syncStories({
					root: ctx.cwd,
					routes: join(ctx.cwd, dir),
					fixtures: join(ctx.cwd, FIXTURES),
					previewGlobals,
				});
		}),
		cliSlots.removeFiles.contribute(() => `${STORIES_DIR}/`),
	],

	commands: {
		dev: {
			description: "Serve every route of the app in each of its query states",
			options: {
				port: {
					type: "number" as const,
					description: "Port Storybook listens on",
					default: 6006,
				},
			},
			handler: async (ctx, flags) => {
				// Storybook reads the generated config, the route tree and the story
				// files, so they are written first, as `slotform dev` writes them.
				await ctx.generate();
				await run(
					ctx.cwd,
					"storybook",
					createRequire(join(ctx.cwd, "package.json")).resolve(
						"storybook/internal/bin/dispatcher",
					),
					[
						"dev",
						"--config-dir",
						`${GENERATED_DIR}/${STORYBOOK_DIR}`,
						"--port",
						String(flags.port),
						"--ci",
						"--no-open",
					],
					ctx.env,
				);
			},
		},
		browser: {
			description:
				"Start the shared Chrome and leave it running; `browser stop` ends it",
			handler: async (ctx) => {
				const word = process.argv[4];
				if (word === "stop") {
					console.log(
						(await stopBrowser(ctx.env))
							? "slotform screens browser: stopped"
							: "slotform screens browser: none running",
					);
					return;
				}
				if (word !== undefined)
					throw new Error(`slotform screens browser: ${word} is not stop`);
				findChrome(ctx.env);
				const { port, pid } = await startBrowser(ctx.env);
				console.log(`slotform screens browser: Chrome ${pid} on port ${port}`);
			},
		},
		shoot: {
			description:
				"Open routes of a live app at each width and mode, shoot them, and judge each: overflow, the render walk, axe",
			options: {
				url: { type: "string" as const, description: "The app's address" },
				route: {
					type: "string" as const,
					description: "A comma list of routes to open (like /,/deploys)",
				},
				width: {
					type: "string" as const,
					description: `A comma list of widths in px (default: ${DEFAULT_WIDTHS.join(",")})`,
				},
				mode: {
					type: "string" as const,
					description: "A comma list of light and dark (default: dark)",
				},
				shots: {
					type: "string" as const,
					description: `The directory for the PNGs (default: ${GENERATED_DIR}/shots)`,
				},
				full: {
					type: "boolean" as const,
					description: `Grow the page to all it holds, up to ${SHOT_MAX_HEIGHT}px`,
					default: false,
				},
				open: {
					type: "string" as const,
					description:
						"After each route, press the control with this text, then judge and shoot it open",
				},
				settle: {
					type: "number" as const,
					description:
						"The most a page may take to go quiet, in ms (default: 10000)",
				},
				cookie: {
					type: "string" as const,
					description: "A cookie to set, name=value, for a guarded route",
				},
				"sign-in": {
					type: "string" as const,
					description: "A URL opened first, which sets the session",
				},
			},
			handler: (ctx, flags) => shoot(flags, ctx.cwd, ctx.env),
		},
		drive: {
			description:
				"Run a plan (slotform screens drive <plan.json> --url <app>) of steps in a live app, judging at each shot",
			options: {
				url: { type: "string" as const, description: "The app's address" },
				shots: {
					type: "string" as const,
					description: `The directory for the PNGs (default: ${GENERATED_DIR}/shots)`,
				},
				full: {
					type: "boolean" as const,
					description: `Grow the page to all it holds, up to ${SHOT_MAX_HEIGHT}px`,
					default: false,
				},
				settle: {
					type: "number" as const,
					description:
						"The most a page may take to go quiet, in ms (default: 10000)",
				},
				cookie: {
					type: "string" as const,
					description: "A cookie to set, name=value, for a guarded route",
				},
				"sign-in": {
					type: "string" as const,
					description: "A URL opened first, which sets the session",
				},
			},
			handler: (ctx, flags) => {
				const plan = process.argv[4];
				if (!plan || plan.startsWith("-"))
					throw new Error(
						"slotform screens drive: name the plan right after drive: drive <plan.json> --url <app>",
					);
				return drive(plan, flags, ctx.cwd, ctx.env);
			},
		},
		serve: {
			description:
				"Run the app's real server on throwaway state with seeded data, for shoot --url and drive --url",
			options: {
				port: {
					type: "number" as const,
					description: "The port to serve on (default: a free one)",
				},
				entry: {
					type: "string" as const,
					description:
						"A Node file that starts the server itself, listening on SLOTFORM_SERVE_PORT, its state in SLOTFORM_SERVE_DIR",
				},
				keep: {
					type: "boolean" as const,
					description: "Leave the scratch directory when the run ends",
					default: false,
				},
			},
			handler: async (ctx, flags) => {
				await ctx.generate();
				const outDir = await ctx.resolve(vite.slots.outDir);
				await serve({
					cwd: ctx.cwd,
					env: ctx.env,
					flags,
					steps: await ctx.resolve(serveSteps),
					envs: await ctx.resolve(serveEnv),
					controls: await ctx.resolve(serveControls),
					targets: await ctx.resolve(serveTargets),
					rpc: await ctx.resolve(api.slots.rpcPrefix),
					vite: outDir === null ? null : binOf(ctx.cwd, "vite"),
				});
			},
		},
		test: {
			description:
				"Check every screen in a headless browser: axe, no horizontal overflow, the render walk, no console output",
			options: {
				all: {
					type: "boolean" as const,
					description:
						"Run every screen, not only those a changed file reaches",
					default: false,
				},
				changed: {
					type: "string" as const,
					description:
						"Run the screens a file changed since this git ref reaches (default: uncommitted changes)",
				},
				screen: {
					type: "string" as const,
					description:
						"Run these screens (a comma list of route ids or screen titles) instead of those a changed file reaches",
				},
				width: {
					type: "string" as const,
					description: `Check at these widths only (a comma list of ${WIDTHS.join(", ")}; default: all)`,
				},
				mode: {
					type: "string" as const,
					description:
						"Check in these modes only (a comma list of the app's modes, light and dark; default: all)",
				},
				state: {
					type: "string" as const,
					description: `Check these states only (a comma list of ${SCREEN_STATES.map(({ state }) => state).join(", ")}; default: all)`,
				},
				shots: {
					type: "string" as const,
					description: `Save a PNG of each screen at each width the run visits into this directory (the viewport, ${HEIGHT}px tall)`,
				},
				full: {
					type: "boolean" as const,
					description: `With --shots, grow the page to all it holds, up to ${SHOT_MAX_HEIGHT}px`,
					default: false,
				},
				open: {
					type: "string" as const,
					description:
						"After a screen draws, press the control with this text or accessible name, then judge and shoot it open",
				},
				search: {
					type: "string" as const,
					description:
						"Draw every screen at this search (like ?q=x) instead of the fixtures' example",
				},
			},
			handler: async (ctx, flags) => {
				const routesDir = await ctx.resolve(react.slots.routesDir);
				const globals = await ctx.resolve(previewGlobals);
				// `--mode` narrows the design system's global of that name.
				// Bad flags fail before anything is generated or started.
				const selection: RunSelection = {
					widths: parseWidths(flags.width),
					exclude: [
						...globalExcludes(globals, "mode", flags.mode),
						...stateExcludes(flags.state),
					],
					shots: parseShots(flags.shots, ctx.cwd),
					full: flags.full === true,
					open: typeof flags.open === "string" ? flags.open : null,
					search: typeof flags.search === "string" ? flags.search : null,
				};
				const requested = typeof flags.screen === "string";
				const files =
					requested && routesDir !== null
						? selectScreens(
								await listScreens(join(ctx.cwd, routesDir)),
								flags.screen,
							).map((id) => `${STORIES_DIR}/${storyPath(id)}`)
						: [];
				const modes = globals.find((g) => g.name === "mode");
				const checked = modes?.checked ?? [];
				console.log(
					[
						"slotform screens test:",
						`widths ${selection.widths.join(", ")};`,
						`modes ${checked.filter((m) => !selection.exclude.includes(`mode:${m}`)).join(", ") || "default"};`,
						`states ${SCREEN_STATES.filter(
							({ state }) => !selection.exclude.includes(`state:${state}`),
						)
							.map(({ state }) => state)
							.join(", ")};`,
						...(selection.shots ? [`shots in ${selection.shots};`] : []),
						...(selection.open ? [`open "${selection.open}";`] : []),
						...(selection.search !== null
							? [`search ${selection.search};`]
							: []),
						`screens ${requested ? files.join(", ") : flags.all ? "all" : `changed${typeof flags.changed === "string" ? ` since ${flags.changed}` : ""}`}`,
					].join(" "),
				);
				findChrome(ctx.env);
				await ctx.generate();
				const started = Date.now();
				try {
					await run(
						ctx.cwd,
						"vitest",
						binOf(ctx.cwd, "vitest"),
						[
							"run",
							"--config",
							`${GENERATED_DIR}/${VITEST_CONFIG}`,
							// A clean tree has nothing to run, which is no failure.
							"--passWithNoTests",
							...files,
							// `--screen` names the files; the changed selection stays only
							// when asked for beside it.
							...(flags.all || (requested && typeof flags.changed !== "string")
								? []
								: [
										"--changed",
										...(typeof flags.changed === "string"
											? [flags.changed]
											: []),
									]),
						],
						{ ...ctx.env, ...selectionEnv(selection) },
					);
				} finally {
					// Listed whether or not the run passed: the shots are taken either way.
					if (selection.shots) {
						const taken = shotsSince(selection.shots, started);
						console.log(
							[`slotform screens test: ${taken.length} shots`, ...taken].join(
								"\n",
							),
						);
					}
				}
			},
		},
	},
});

export type { PreviewGlobal } from "./types.ts";
