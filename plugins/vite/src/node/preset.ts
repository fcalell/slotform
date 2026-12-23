import { resolve } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import { completedGeneration, generationSettled } from "@slotform/cli/outputs";
import type { Plugin } from "vite";

export { excludedImportsPlugin } from "./excluded.ts";

/** Keeps a build and the dev server on one completed generation: a build of files `slotform generate` did not finish, or that change under it, fails, and the dev server holds requests until a generation in progress ends. */
export function generationPlugin(): Plugin {
	const root = process.cwd();
	let building: string | undefined;
	return {
		name: "slotform:generation",
		enforce: "pre",
		configResolved(config) {
			if (config.command === "build") building = completedGeneration(root);
		},
		buildEnd(error) {
			if (building !== undefined && error === undefined)
				completedGeneration(root, building);
		},
		configureServer(server) {
			server.middlewares.use((_request, response, next) => {
				generationSettled(root).then((settled) => {
					if (settled) return next();
					response.statusCode = 503;
					response.setHeader("Content-Type", "text/plain; charset=utf-8");
					response.end(
						"The generated files are not one completed generation: run `slotform generate`.",
					);
				}, next);
			});
		},
	};
}

export function providersPlugin(): Plugin {
	const path = resolve(`${GENERATED_DIR}/virtual-providers.tsx`);
	return {
		name: "slotform:providers",
		resolveId: (source) =>
			source === "virtual:slotform-providers" ? path : null,
	};
}

export function schemaPlugin(): Plugin {
	const path = resolve(`${GENERATED_DIR}/schema.ts`);
	return {
		name: "slotform:schema",
		resolveId: (source) => (source === "virtual:slotform-schema" ? path : null),
	};
}
