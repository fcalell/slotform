import type { Plugin } from "vite";

export function canvasPlugin(): Plugin {
	return {
		name: "slotform:canvas",
		config: () => ({
			optimizeDeps: {
				exclude: ["@slotform/react-ui/lib/canvas-layout"],
				include: ["@slotform/react-ui > elkjs/lib/elk-api.js"],
			},
		}),
	};
}
