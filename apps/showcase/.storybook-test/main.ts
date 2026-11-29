import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-vite";
import roster from "../.storybook/main.ts";

const config: StorybookConfig = {
	...roster,
	previewAnnotations: (entries = []) => [
		...entries,
		fileURLToPath(new URL("../.storybook/preview.tsx", import.meta.url)),
		fileURLToPath(new URL("./shots.ts", import.meta.url)),
	],
};

export default config;
