import { LINT_PATH, lintConfig } from "../templates/biome.ts";
import {
	extendsNodeTsx,
	tsconfigFiles,
	tsconfigLayout,
	workerTsconfig,
} from "../templates/tsconfig.ts";
import { cliSlots } from "./cli-slots.ts";
import type { GraphPlugin } from "./graph.ts";
import { cliGuide, GUIDE_PATH, renderGuide } from "./guide.ts";
import { cliManifest, TYPES_NODE_SPEC } from "./manifest.ts";

export function corePlugin(pluginNames: readonly string[]): GraphPlugin {
	const layout = tsconfigLayout(pluginNames);
	return {
		name: "cli",
		contributes: [
			cliSlots.workerTsconfig.contribute(() => workerTsconfig(layout)),
			cliSlots.initScaffolds.contribute(async (ctx) =>
				tsconfigFiles(
					{
						...layout,
						procedurePaths: await ctx.resolve(cliSlots.tsconfigPaths),
						nativeTypes: await ctx.resolve(cliSlots.tsconfigTypes),
					},
					(await ctx.fileExists("tsconfig.json"))
						? await ctx.readFile("tsconfig.json")
						: null,
				).map((file) => ({ ...file, plugin: "cli" })),
			),
			cliSlots.initDevDeps.contribute(() =>
				extendsNodeTsx(layout) ? { "@types/node": TYPES_NODE_SPEC } : undefined,
			),
			cliSlots.guide.contribute(() =>
				cliGuide.map((e) => ({
					domain: "cli",
					package: cliManifest.name,
					...e,
				})),
			),
			cliSlots.artifactFiles.contribute(async (ctx) => {
				const guide = renderGuide(await ctx.resolve(cliSlots.guide), ctx.cwd);
				for (const { entry, reason } of guide.missing)
					ctx.log.warn(
						`No guide page for "${entry.trigger}" (${entry.package}, ${entry.page}): ${reason}. Run pnpm install, then slotform generate.`,
					);
				return { path: GUIDE_PATH, content: guide.content };
			}),
			cliSlots.artifactFiles.contribute(async (ctx) => ({
				path: LINT_PATH,
				content: lintConfig(
					await ctx.resolve(cliSlots.lintPlugins),
					await ctx.resolve(cliSlots.lintIgnore),
				),
			})),
		],
	};
}
