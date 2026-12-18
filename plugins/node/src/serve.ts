import type { ServiceSpec } from "./server/index.ts";

export const fixtureSockets: ServiceSpec = {
	name: "fixture-sockets",
	start({ ws, http }) {
		http.mount("/fixture/socket", async (request) => {
			const session = await http.session(request);
			if (session === null)
				return new Response("fixture socket: no session", { status: 401 });
			if (new URL(request.url).searchParams.get("close") !== "1")
				return new Response("fixture socket: give close=1", { status: 400 });
			ws.retire({
				kind: "session",
				sessionId: String(session.session.id),
				userId: String(session.user.id),
			});
			return new Response("closed");
		});
	},
};
