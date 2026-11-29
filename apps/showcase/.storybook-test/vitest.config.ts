import { fileURLToPath, pathToFileURL } from "node:url";
import { browserProject } from "@slotform/screens/browser";
import {
	EXCLUDE_ENV,
	parseList,
	SHOTS_ENV,
	WIDTHS_ENV,
	writeStorybookConfig,
} from "@slotform/screens/node";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { mergeConfig, type UserConfig } from "vite";
import { defineConfig } from "vitest/config";
import slotformConfig from "../slotform.config.ts";

const host = await writeStorybookConfig({
	config: slotformConfig,
	cwd: fileURLToPath(new URL("..", import.meta.url)),
	env: process.env,
});
const roster = (
	(await import(pathToFileURL(host).href)) as { default: UserConfig }
).default;

export default mergeConfig(
	roster,
	defineConfig({
		test: {
			projects: [
				{
					extends: true,
					plugins: [
						storybookTest({
							configDir: fileURLToPath(new URL(".", import.meta.url)),
							tags: { exclude: parseList(process.env[EXCLUDE_ENV]) },
						}),
					],
					test: {
						name: "roster",
						provide: {
							storyWidths: parseList(process.env[WIDTHS_ENV]).map(Number),
							storyShots: process.env[SHOTS_ENV] ?? "",
						},
						...browserProject(process.env),
					},
				},
			],
		},
	}),
);
