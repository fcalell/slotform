import "../.slotform/app.css";
import type { Preview } from "@storybook/react-vite";
import Providers from "../.slotform/virtual-providers.tsx";

const MODES = ["light", "dark"];

const preview: Preview = {
	initialGlobals: { mode: "light" },
	globalTypes: {
		mode: { toolbar: { title: "Mode", items: MODES, dynamicTitle: true } },
	},
	decorators: [
		(Story, context) => {
			document.documentElement.classList.toggle(
				"dark",
				context.globals.mode === "dark",
			);
			return (
				<Providers key={context.id}>
					<Story />
				</Providers>
			);
		},
	],
};

export default preview;
