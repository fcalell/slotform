import { fileURLToPath, pathToFileURL } from "node:url";
import { browserProject, DESKTOP, PHONE } from "@slotform/screens/browser";
import { writeStorybookConfig } from "@slotform/screens/node";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { mergeConfig, type UserConfig } from "vite";
import { defineConfig } from "vitest/config";
import slotformConfig from "../slotform.config.ts";

// The roster run: docs/architecture/ui-core/showcase.md, "The roster run".
const app = fileURLToPath(new URL("..", import.meta.url));

// The roster's own Vite config, the one its Storybook serves on.
const host = await writeStorybookConfig({
	config: slotformConfig,
	cwd: app,
	// The Vitest config is the run's process entry.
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
						}),
					],
					test: {
						name: "roster",
						provide: {
							storyWidths: [PHONE, DESKTOP],
							storyShots: `${app}${process.env.SHOTS ?? "shots/stories"}`,
						},
						...browserProject(process.env),
					},
				},
			],
		},
	}),
);
