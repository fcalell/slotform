import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { api } from "@slotform/api";
import { GENERATED_DIR, plugin, slot, slotsOf } from "@slotform/cli";
import { cliSlots, emitArtifact } from "@slotform/cli/cli-slots";
import { react } from "@slotform/react";
import { vite } from "@slotform/vite";
import { z } from "zod";
import manifest from "../package.json" with { type: "json" };
import { startBrowser, stopBrowser } from "./node/browser.ts";
import { findChrome } from "./node/chrome.ts";
import {
	FIXTURES,
	PLAYS,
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
import { globalTag, SCREEN_STATES, stateTag } from "./node/screens.ts";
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
import { shoot } from "./node/shoot.ts";
import {
	listScreens,
	STORIES_DIR,
	storyOutputs,
	storyPath,
} from "./node/stories.ts";
import type {
	OperationAnswers,
	PreviewGlobal,
	PreviewPartModule,
	ServeEnv,
	ServeStep,
	ServeTarget,
} from "./types.ts";
import type { ScreenState } from "./ui/answers.ts";
import { ASKABLE_WIDTHS, HEIGHT, SHOT_MAX_HEIGHT, WIDTHS } from "./widths.ts";

const SOURCE = "screens";

const apiSlots = slotsOf<typeof api>("api");

const handlerModules = slot.list<string>({
	source: SOURCE,
	name: "handlerModules",
	sortBy: (a, b) => a.localeCompare(b),
});

const fixtureModules = slot.list<string>({
	source: SOURCE,
	name: "fixtureModules",
	sortBy: (a, b) => a.localeCompare(b),
});

const previewParts = slot.list<PreviewPartModule>({
	source: SOURCE,
	name: "previewParts",
	sortBy: (a, b) => a.source.localeCompare(b.source),
	uniqueBy: (part) => part.source,
});

const states = slot.derived({
	source: SOURCE,
	name: "states",
	inputs: {},
	compute: (_inp, ctx): ScreenState[] =>
		ctx.has("api") ? SCREEN_STATES.map(({ state }) => state) : ["data"],
});

const previewGlobals = slot.list<PreviewGlobal>({
	source: SOURCE,
	name: "previewGlobals",
	sortBy: (a, b) => a.name.localeCompare(b.name),
});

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

const serveControls = slot.list<string>({
	source: SOURCE,
	name: "serveControls",
});

const serveRpc = slot.derived({
	source: SOURCE,
	name: "serveRpc",
	inputs: {},
	compute: (_inp, ctx): Promise<string> | null =>
		ctx.has("api") ? ctx.resolve(apiSlots.rpcPrefix) : null,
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
		routerContext: react.slots.routerContext,
		previewParts,
		states,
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

const testMain = slot.derived({
	source: SOURCE,
	name: "testMain",
	inputs: { routesDir: react.slots.routesDir },
	compute: (inp): string | null =>
		inp.routesDir === null ? null : renderStorybookMain({ checks: true }),
});

const vitestConfig = slot.derived({
	source: SOURCE,
	name: "vitestConfig",
	inputs: { viteConfig },
	compute: (inp): string | null =>
		inp.viteConfig === null ? null : renderVitestConfig(),
});

function binOf(cwd: string, name: string): string {
	const manifest = createRequire(join(cwd, "package.json")).resolve(
		`${name}/package.json`,
	);
	const { bin } = JSON.parse(readFileSync(manifest, "utf8")) as {
		bin?: Record<string, string>;
	};
	const file = bin?.[name];
	if (!file) throw new Error(`${name} declares no bin named ${name}`);
	return join(dirname(manifest), file);
}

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

const options = z.strictObject({
	stories: z.boolean().default(true),
});

function requireStories({ stories }: z.output<typeof options>): void {
	if (!stories)
		throw new Error(
			"Storybook is disabled. To use screens dev or test, enable stories in screens() and install the dependencies listed by slotform inspect.",
		);
}

/** Serve a real app and preview its routes. Set stories to false to skip story generation and installation of Storybook, Vitest and MSW. */
export const screens = plugin("screens", {
	label: "Screens",
	schema: options,

	requires: ["react"],

	guide: [
		{
			page: "screens",
			trigger:
				"Drawing, testing or shooting a screen with `slotform screens`, or writing its fixtures, plays or seed",
		},
	],

	slots: {
		handlerModules,
		fixtureModules,
		serveSteps,
		serveEnv,
		serveControls,
		serveRpc,
		serveTargets,
		previewParts,
		states,
		previewGlobals,
		viteConfig,
		storybookMain,
		testMain,
		vitestConfig,
	},

	contributes: (self) => {
		const setup = cliSlots.initPrompts.contribute(() => ({
			plugin: SOURCE,
			ask: async ({ prompt }) =>
				(await prompt.confirm("Preview and test routes with Storybook?", {
					default: true,
				}))
					? {}
					: { stories: false },
		}));
		if (!self.options.stories) return [setup];
		const peers = manifest.peerDependencies;
		return [
			setup,
			cliSlots.gitignore.contribute(() => STORIES_DIR),
			cliSlots.initDevDeps.contribute(() => ({
				"@storybook/addon-vitest": peers["@storybook/addon-vitest"],
				"@storybook/react-vite": peers["@storybook/react-vite"],
				"@vitest/browser": peers["@vitest/browser"],
				msw: peers.msw,
				storybook: peers.storybook,
				vitest: peers.vitest,
			})),
			self.slots.previewParts.contribute(async (ctx) =>
				ctx.has("api")
					? {
							source: "@slotform/screens/operations",
							options: {
								prefixes: await ctx.resolve(apiSlots.routePrefixes),
								rpcPrefix: await ctx.resolve(apiSlots.rpcPrefix),
							} satisfies OperationAnswers,
						}
					: undefined,
			),
			self.slots.previewParts.contribute((ctx) =>
				ctx.has("query")
					? { source: "@slotform/screens/reads", options: null }
					: undefined,
			),
			emitArtifact(`${GENERATED_DIR}/${VITE_CONFIG}`, self.slots.viteConfig),
			emitArtifact(
				`${GENERATED_DIR}/${STORYBOOK_DIR}/main.ts`,
				self.slots.storybookMain,
			),
			emitArtifact(
				`${GENERATED_DIR}/${TEST_STORYBOOK_DIR}/main.ts`,
				self.slots.testMain,
			),
			emitArtifact(
				`${GENERATED_DIR}/${VITEST_CONFIG}`,
				self.slots.vitestConfig,
			),

			cliSlots.artifactFiles.contribute(async (ctx) => {
				const dir = await ctx.resolve(react.slots.routesDir);
				if (dir === null) return undefined;
				return storyOutputs({
					root: ctx.cwd,
					routes: join(ctx.cwd, dir),
					fixtures: join(ctx.cwd, FIXTURES),
					plays: join(ctx.cwd, PLAYS),
					previewGlobals: await ctx.resolve(self.slots.previewGlobals),
					states: await ctx.resolve(self.slots.states),
				});
			}),
		];
	},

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
				requireStories(ctx.options);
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
				"Open routes of a live app at each width and mode and shoot them",
			options: {
				url: { type: "string" as const, description: "The app's address" },
				route: {
					type: "string" as const,
					description: "A comma list of routes to open (like /,/deploys)",
				},
				width: {
					type: "string" as const,
					description: `A comma list of widths in px (default: ${WIDTHS.join(",")})`,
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
				reach: {
					type: "string" as const,
					description:
						"A comma list of origins off this machine's loopback that --url and --sign-in may name; any other is refused before contact",
				},
			},
			handler: (ctx, flags) => shoot(flags, ctx.cwd, ctx.env),
		},
		drive: {
			description:
				"Run a plan (slotform screens drive <plan.json> --url <app>) of steps in a live app, shooting at each shot step",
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
				reach: {
					type: "string" as const,
					description:
						"A comma list of origins off this machine's loopback that --url and --sign-in may name; any other is refused before contact",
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
				watch: {
					type: "boolean" as const,
					description:
						"Serve the web client from Vite's dev server and restart the server on an edit, for working on the app",
					default: false,
				},
				server: {
					type: "string" as const,
					description:
						"With --watch, a server already running, as its URL: Vite passes the worker's paths to it, and no server is started or seeded",
				},
				script: {
					type: "string" as const,
					description:
						"The path of a script that the served page runs before the app, such as a stand-in for what a desktop app gives its page",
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
					rpc: await ctx.resolve(serveRpc),
					vite: outDir === null ? null : binOf(ctx.cwd, "vite"),
				});
			},
		},
		test: {
			description:
				"Draw every screen in a headless browser and fail any that throws or logs an error or a warning",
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
					description: `Draw at these widths only (a comma list of ${ASKABLE_WIDTHS.join(", ")}; default: ${WIDTHS.join(", ")})`,
				},
				mode: {
					type: "string" as const,
					description:
						"Draw in these modes only (a comma list of the app's modes, light and dark; default: all)",
				},
				state: {
					type: "string" as const,
					description: `Draw these states only (a comma list of those the app draws, out of ${SCREEN_STATES.map(({ state }) => state).join(", ")}; default: all)`,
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
						"After a screen draws, press the control with this text or accessible name, then shoot it open",
				},
				search: {
					type: "string" as const,
					description:
						"Draw every screen at this search (like ?q=x) instead of the fixtures' example",
				},
			},
			handler: async (ctx, flags) => {
				requireStories(ctx.options);
				const routesDir = await ctx.resolve(react.slots.routesDir);
				const globals = await ctx.resolve(previewGlobals);
				const drawn = await ctx.resolve(states);
				const selection: RunSelection = {
					widths: parseWidths(flags.width),
					exclude: [
						...globalExcludes(globals, "mode", flags.mode),
						...stateExcludes(flags.state, drawn),
					],
					shots: parseShots(flags.shots, ctx.cwd),
					full: flags.full === true,
					open: typeof flags.open === "string" ? flags.open : null,
					search: typeof flags.search === "string" ? flags.search : null,
				};
				const requested = typeof flags.screen === "string";
				const screens =
					routesDir === null ? [] : await listScreens(join(ctx.cwd, routesDir));
				const files = requested
					? selectScreens(screens, flags.screen).map(storyFile)
					: [];
				const modes = globals.find((g) => g.name === "mode");
				const checked = modes?.checked ?? [];
				const drawnModes = checked.filter(
					(m) => !selection.exclude.includes(globalTag("mode", m)),
				);
				const drawnStates = drawn.filter(
					(state) => !selection.exclude.includes(stateTag(state)),
				);
				console.log(
					[
						"slotform screens test:",
						`widths ${selection.widths.join(", ")};`,
						`modes ${drawnModes.join(", ") || "default"};`,
						`states ${drawnStates.join(", ")};`,
						...(selection.shots ? [`shots in ${selection.shots};`] : []),
						...(selection.open ? [`open "${selection.open}";`] : []),
						...(selection.search !== null
							? [`search ${selection.search};`]
							: []),
						`screens ${requested ? files.join(", ") : flags.all ? "all" : `changed${typeof flags.changed === "string" ? ` since ${flags.changed}` : ""}`}`,
					].join(" "),
				);
				if (
					!flags.all &&
					(!requested || typeof flags.changed === "string") &&
					!inGitRepository(ctx.cwd)
				) {
					throw new Error(
						"slotform screens test without --all or --screen reads the changed files from Git (as does --changed), and this directory is not in a Git repository. Pass --all or --screen <list>, or run git init.",
					);
				}
				findChrome(ctx.env);
				await ctx.generate();
				const started = Date.now();
				const report = join(ctx.cwd, GENERATED_DIR, REVIEW_REPORT);
				rmSync(report, { force: true });
				try {
					await run(
						ctx.cwd,
						"vitest",
						binOf(ctx.cwd, "vitest"),
						[
							"run",
							"--config",
							`${GENERATED_DIR}/${VITEST_CONFIG}`,
							"--passWithNoTests",
							"--reporter=default",
							"--reporter=json",
							`--outputFile.json=${report}`,
							...files,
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
					const ran = reviewed(report, files);
					const left = leftOut({
						widths: without(WIDTHS, selection.widths),
						modes: without(checked, drawnModes),
						states: without(drawn, drawnStates),
						screens: screens.filter(
							(id) => !ran.some((file) => file.endsWith(storyFile(id))),
						),
					});
					console.log(
						`slotform screens test: ${left ? `not covered: ${left}` : "every screen, state, mode and width covered"}`,
					);
				} finally {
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

function inGitRepository(cwd: string): boolean {
	return (
		spawnSync("git", ["rev-parse", "--show-toplevel"], {
			cwd,
			stdio: "ignore",
		}).status === 0
	);
}

const REVIEW_REPORT = "screens-review.json";

interface ReviewReport {
	numPassedTests: number;
	numFailedTests: number;
	numPendingTests: number;
	numTodoTests: number;
	testResults: {
		name: string;
		assertionResults: { fullName: string; status: string }[];
	}[];
}

const storyFile = (id: string) => `${STORIES_DIR}/${storyPath(id)}`;

const without = <T>(all: readonly T[], kept: readonly T[]) =>
	all.filter((item) => !kept.includes(item));

const leftOut = (axes: Record<string, readonly (string | number)[]>) =>
	Object.entries(axes)
		.filter(([, items]) => items.length > 0)
		.map(([axis, items]) => `${axis} ${items.join(", ")}`)
		.join("; ");

function reviewed(path: string, requested: readonly string[]): string[] {
	if (!existsSync(path))
		throw new Error(
			"slotform screens test: the run wrote no report, so no case can be counted as reviewed",
		);
	const report = JSON.parse(readFileSync(path, "utf8")) as ReviewReport;
	const executed = report.numPassedTests + report.numFailedTests;
	const skipped = report.testResults.flatMap((file) =>
		file.assertionResults
			.filter((a) => a.status !== "passed" && a.status !== "failed")
			.map((a) => a.fullName),
	);
	console.log(
		`slotform screens test: ${report.testResults.length} story files, ${executed} cases executed (${report.numPassedTests} passed, ${report.numFailedTests} failed), ${skipped.length} skipped`,
	);
	if (executed === 0)
		throw new Error(
			"slotform screens test: no case ran, and an empty review proves nothing. Name the screens with --screen, or pass --all",
		);
	const unrun = requested.filter(
		(file) =>
			!report.testResults.some(
				(result) =>
					result.name.endsWith(file) &&
					result.assertionResults.some(
						(a) => a.status === "passed" || a.status === "failed",
					),
			),
	);
	if (unrun.length > 0)
		throw new Error(
			`slotform screens test: no case of ${unrun.join(", ")} ran, though named with --screen`,
		);
	if (skipped.length > 0)
		throw new Error(
			`slotform screens test: ${skipped.length} selected case(s) did not run: ${skipped.join(", ")}`,
		);
	return report.testResults.map((result) => result.name);
}

export type { PreviewGlobal } from "./types.ts";
