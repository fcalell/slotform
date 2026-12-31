import { plugin, slotformSpec, slotsOf } from "@slotform/cli";
import { cliSlots } from "@slotform/cli/cli-slots";
import { node, type ServerEntry, type ServiceEntry } from "@slotform/node";
import type { screens } from "@slotform/screens";
import type { vite } from "@slotform/vite";
import { socketOptions } from "./options.ts";
import { SOCKET_PATH } from "./path.ts";

const viteSlots = slotsOf<typeof vite>("vite");
const screensSlots = slotsOf<typeof screens>("screens");

/** Serve typed WebSocket channels on the Node listener. Set frame to bound each incoming message in bytes. */
export const ws = plugin("ws", {
	label: "WebSocket channels",
	schema: socketOptions,
	requires: ["node"],
	guide: [
		{
			page: "channels",
			trigger:
				"Defining a channel, sending or receiving messages, or following a live read",
		},
	],
	contributes: (self) => [
		cliSlots.initDeps.contribute((ctx) =>
			ctx.has("query") && !ctx.has("react-ui")
				? { "@slotform/ui-core": slotformSpec() }
				: undefined,
		),
		node.slots.upgrade.contribute(async (ctx): Promise<ServerEntry> => {
			if ((await ctx.resolve(node.slots.serverListen)) === null)
				throw new Error(
					"ws needs a port, and node({ listen: false }) opens none.",
				);
			return {
				imports: [{ source: "@slotform/ws/server", named: ["socketUpgrade"] }],
				expression: {
					kind: "call",
					callee: { kind: "identifier", name: "socketUpgrade" },
					args: [
						{
							kind: "object",
							properties: [
								{
									key: "frame",
									value: { kind: "number", value: self.options.frame },
								},
							],
						},
					],
				},
			};
		}),
		node.slots.fixtureServices.contribute(
			(): ServiceEntry => ({
				name: "fixture-sockets",
				imports: [{ source: "@slotform/ws/serve", named: ["fixtureSockets"] }],
				expression: { kind: "identifier", name: "fixtureSockets" },
			}),
		),
		viteSlots.serverProxy.contribute(async (ctx) => {
			const listen = await ctx.resolve(node.slots.serverListen);
			if (!listen) return undefined;
			return {
				path: SOCKET_PATH,
				target: `http://localhost:${listen.port}`,
				ws: true,
			};
		}),
		screensSlots.handlerModules.contribute(() => "@slotform/ws/screens"),
	],
});
