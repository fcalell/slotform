import { LINT_PATH, lintConfig } from "../templates/biome.ts";
import {
	extendsNodeTsx,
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
			cliSlots.artifactFiles.contribute(async (ctx) => ({
				path: GUIDE_PATH,
				content: renderGuide(await ctx.resolve(cliSlots.guide)),
			})),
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
