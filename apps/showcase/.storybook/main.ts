import { fileURLToPath } from "node:url";
import { writeStorybookConfig } from "@slotform/screens/node";
import type { StorybookConfig } from "@storybook/react-vite";
import slotformConfig from "../slotform.config.ts";
import { sealedPages } from "./sealed.ts";

const config: StorybookConfig = {
	stories: ["../src/components/*.stories.tsx"],
	staticDirs: ["../public"],
	viteFinal: (config) => ({
		...config,
		plugins: [sealedPages(), config.plugins],
	}),
	framework: {
		name: "@storybook/react-vite",
		options: {
			builder: {
				viteConfigPath: await writeStorybookConfig({
					config: slotformConfig,
					cwd: fileURLToPath(new URL("..", import.meta.url)),
					env: process.env,
				}),
			},
		},
	},
};

export default config;
