import { GENERATED_DIR } from "../lib/generated-dir.ts";
import type { LintPlugin } from "../specs.ts";

export const LINT_PATH = `${GENERATED_DIR}/biome.json`;

export function biomeTemplate(options: { rootConfig: string | null }): string {
	const lint = `./${LINT_PATH}`;
	const config = options.rootConfig
		? { root: false, extends: [options.rootConfig, lint] }
		: {
				$schema: "./node_modules/@biomejs/biome/configuration_schema.json",
				extends: ["@slotform/biome-config/shared.json", lint],
			};

	return `${JSON.stringify(config, null, "\t")}\n`;
}

export function lintConfig(
	plugins: readonly LintPlugin[],
	ignore: readonly string[],
): string {
	const entries = plugins.map(({ path, includes }) => ({
		path: `node_modules/${path}`,
		includes,
	}));
	const overrides: object[] = [];
	if (ignore.length > 0) {
		overrides.push({
			includes: ignore.flatMap((glob) => [glob, `${glob}/**`]),
			linter: { enabled: false },
			formatter: { enabled: false },
			assist: { enabled: false },
		});
	}
	return `${JSON.stringify({ root: false, plugins: entries, overrides }, null, "\t")}\n`;
}
