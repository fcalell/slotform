import Providers from "virtual:slotform-providers";
import { parts, previewGlobals } from "virtual:slotform-screens";
import type { Preview } from "@storybook/react-vite";
import { applyGlobals, globalTypes, initialGlobals } from "./globals.ts";

const observers = parts.flatMap((part) =>
	part.Observer ? [part.Observer] : [],
);

const preview: Preview = {
	initialGlobals: initialGlobals(previewGlobals),
	globalTypes: globalTypes(previewGlobals),
	decorators: [
		(Story, context) => {
			applyGlobals(document.documentElement, previewGlobals, context.globals);
			return (
				<Providers key={context.id}>
					{observers.map((Observer, index) => (
						<Observer key={String(index)} />
					))}
					<Story />
				</Providers>
			);
		},
	],
};

export default preview;
