import { HttpResponse, http } from "@slotform/screens/msw";
import { session, user } from "./screens-session.ts";
import { AUTH_PREFIX } from "./types.ts";

export default [
	http.get(`*${AUTH_PREFIX}/get-session`, () =>
		HttpResponse.json({ session, user }),
	),
];
