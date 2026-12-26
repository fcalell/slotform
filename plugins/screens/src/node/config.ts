import { literalToProps, type TsExpression } from "@slotform/cli/ast";
import { routerPluginFor } from "@slotform/react/codegen";
import { renderViteConfig, type ViteConfigValues } from "@slotform/vite/node";
import type { ScreensConfigValues } from "../types.ts";
import { TEST_STORYBOOK_DIR, VITE_CONFIG } from "./files.ts";
import {
	EXCLUDE_ENV,
	FULL_ENV,
	OPEN_ENV,
	SHOTS_ENV,
	WIDTHS_ENV,
} from "./select.ts";

export const FIXTURES = "src/app/fixtures.ts";

export const PLAYS = "src/app/plays.ts";

const ident = (name: string): TsExpression => ({ kind: "identifier", name });

const configDir: TsExpression = {
	kind: "call",
	callee: ident("fileURLToPath"),
	args: [
		{
			kind: "new",
			callee: ident("URL"),
			args: [
				{ kind: "string", value: "." },
				{ kind: "member", object: ident("import.meta"), property: "url" },
			],
		},
	],
};

const ownRoot: TsExpression = {
	kind: "call",
	callee: ident("searchForWorkspaceRoot"),
	args: [
		{
			kind: "call",
			callee: ident("fileURLToPath"),
			args: [
				{
					kind: "call",
					callee: {
						kind: "member",
						object: ident("import.meta"),
						property: "resolve",
					},
					args: [{ kind: "string", value: "@slotform/screens" }],
				},
			],
		},
	],
};

function hosted(values: ViteConfigValues): ViteConfigValues {
	return { ...values, serverProxy: [], clientHeaders: {}, devServerPort: 0 };
}

export function renderScreensConfig(values: ScreensConfigValues): string {
	const props = literalToProps({
		fixtures: `../${FIXTURES}`,
		plays: `../${PLAYS}`,
		routesDir: `../${values.routesDir}`,
		entryImports: values.entryImports.flatMap((spec) =>
			"sideEffect" in spec ? [spec.source] : [],
		),
		routerBindings: values.routerBindings.flatMap((spec) =>
			"named" in spec
				? spec.named.map((entry) => ({
						source: spec.source,
						name: typeof entry === "string" ? entry : entry.name,
					}))
				: [],
		),
		routerContext: values.routerContext,
		previewParts: values.previewParts,
		states: values.states,
		handlerModules: values.handlerModules,
		fixtureModules: values.fixtureModules,
		previewGlobals: values.previewGlobals,
	});
	const plugin: TsExpression = {
		kind: "call",
		callee: ident("screensPlugin"),
		args: [
			{
				kind: "object",
				properties: [
					{ key: "slotformDir", value: configDir },
					...Object.entries(props).map(([key, value]) => ({ key, value })),
				],
			},
		],
	};
	const router = routerPluginFor({
		...values.routerOptions,
		autoCodeSplitting: false,
	});
	return renderViteConfig(
		hosted({
			...values,
			configImports: [
				...values.configImports,
				...router.imports,
				{ source: "node:url", named: ["fileURLToPath"] },
				{ source: "@slotform/screens/vite", named: ["screensPlugin"] },
			],
			pluginCalls: [router.call, ...values.pluginCalls, plugin],
			fsAllow: [...values.fsAllow, ownRoot],
			optimizeExclude: [...values.optimizeExclude, "@slotform/screens"],
		}),
	);
}

export function renderComponentHostConfig(values: ViteConfigValues): string {
	return renderViteConfig(
		hosted({
			...values,
			configImports: [
				...values.configImports,
				{ source: "@slotform/screens/vite", named: ["storybookHost"] },
			],
			pluginCalls: [
				...values.pluginCalls,
				{ kind: "call", callee: ident("storybookHost"), args: [] },
			],
		}),
	);
}

export function renderStorybookMain(options: { checks: boolean }): string {
	return [
		'import { fileURLToPath } from "node:url";',
		'import { screensMain } from "@slotform/screens/storybook";',
		"",
		"export default screensMain({",
		`\tchecks: ${options.checks},`,
		"\t// The project root, two levels above this file.",
		'\troot: fileURLToPath(new URL("../..", import.meta.url)),',
		"});",
		"",
	].join("\n");
}

export function renderVitestConfig(): string {
	return `import { fileURLToPath } from "node:url";
import { workspaceTriggers } from "@slotform/screens/node";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { browserProject } from "@slotform/screens/browser";
import { configDefaults, defineConfig } from "vitest/config";
import screens from "./${VITE_CONFIG}";

const list = (value: string | undefined) =>
	(value ?? "").split(",").filter(Boolean);
const widths = list(process.env.${WIDTHS_ENV}).map(Number);
const exclude = list(process.env.${EXCLUDE_ENV});
const shots = process.env.${SHOTS_ENV} ?? "";
const full = process.env.${FULL_ENV} === "1";
const open = process.env.${OPEN_ENV} ?? "";

export default defineConfig({
	...screens,
	// The story reads \`--search\` from \`import.meta.env\`.
	envPrefix: ["VITE_", "SLOTFORM_SCREENS_"],
	test: {
		// A shot is a file that the browser asks Vitest to write.
		api: { allowWrite: true },
		// A change to a linked package's compiled side reaches no screen's module
		// graph, so it reruns every screen.
		forceRerunTriggers: [
			...configDefaults.forceRerunTriggers,
			...workspaceTriggers(fileURLToPath(new URL("..", import.meta.url))),
		],
		projects: [
			{
				extends: true,
				plugins: [
					storybookTest({
						configDir: fileURLToPath(new URL("./${TEST_STORYBOOK_DIR}", import.meta.url)),
						tags: { exclude },
					}),
				],
				test: {
					name: "screens",
					provide: {
						screensWidths: widths,
						screensShots: shots,
						screensFull: full,
						screensOpen: open,
					},
					...browserProject(process.env),
				},
			},
		],
	},
});
`;
}
