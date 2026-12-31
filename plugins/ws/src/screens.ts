import { channelAnswer } from "@slotform/screens/channels";
import { ws } from "@slotform/screens/msw";
import { currentStory } from "@slotform/screens/story";
import { SOCKET_PATH } from "./path.ts";
import type { ServerFrame } from "./protocol.ts";

const socket = ws.link(`*${SOCKET_PATH}`);

export default [
	socket.addEventListener("connection", ({ client }) => {
		if (currentStory().state === "error") return client.close(1011, "error");
		client.addEventListener("message", async (event) => {
			if (typeof event.data !== "string") return;
			let frame: { t?: unknown; ch?: unknown };
			try {
				frame = JSON.parse(event.data);
			} catch {
				return;
			}
			if (frame.t !== "sub" || typeof frame.ch !== "string") return;
			const { channels, params, state } = currentStory();
			const answer = await channelAnswer(frame.ch, channels, params, state);
			if (!answer.send) return;
			const reply: ServerFrame = answer.send;
			client.send(JSON.stringify(reply));
		});
	}),
];
