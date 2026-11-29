import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { GENERATED_DIR } from "@slotform/cli";
import type { StorybookConfig } from "@storybook/react-vite";
import { VITE_CONFIG } from "./files.ts";
import { STORIES_DIR } from "./stories.ts";

interface ScreensMainOptions {
	checks: boolean;
	root: string;
}

export function screensMain({
	checks,
	root,
}: ScreensMainOptions): StorybookConfig {
	return {
		stories: [`../../${STORIES_DIR}/**/*.stories.ts`],
		framework: {
			name: "@storybook/react-vite",
			options: {
				builder: {
					viteConfigPath: join(root, GENERATED_DIR, VITE_CONFIG),
				},
			},
		},
		previewAnnotations: (entries = []) => [
			...entries,
			fileURLToPath(import.meta.resolve("@slotform/screens/preview")),
			...(checks
				? [fileURLToPath(import.meta.resolve("@slotform/screens/checks"))]
				: []),
		],
	};
}
