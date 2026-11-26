import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-vite";
import roster from "../.storybook/main.ts";

// The roster's Storybook with the run's shots, which only `test-stories`
// loads: docs/architecture/ui-core/showcase.md, "The roster run".
const config: StorybookConfig = {
	...roster,
	previewAnnotations: (entries = []) => [
		...entries,
		fileURLToPath(new URL("../.storybook/preview.tsx", import.meta.url)),
		// After the roster's preview, so its `initialGlobals` lifts the density pin
		// the preview sets.
		fileURLToPath(new URL("./shots.ts", import.meta.url)),
	],
};

export default config;
