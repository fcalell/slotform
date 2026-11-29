import "../.slotform/app.css";
import {
	applyGlobals,
	globalTypes,
	initialGlobals,
} from "@slotform/screens/globals";
import type { Preview } from "@storybook/react-vite";
import Providers from "../.slotform/virtual-providers.tsx";
import { previewGlobals } from "../stories/globals.ts";

const preview: Preview = {
	initialGlobals: initialGlobals(previewGlobals),
	globalTypes: globalTypes(previewGlobals),
	decorators: [
		(Story, context) => {
			applyGlobals(document.documentElement, previewGlobals, context.globals);
			return (
				<Providers key={context.id}>
					<Story />
				</Providers>
			);
		},
	],
};

export default preview;
