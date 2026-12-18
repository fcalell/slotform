import { query } from "virtual:slotform-operations";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";

const email = z.object({ email: z.string() });

export const account = {
	request: query({ expose: { client: true }, reads: ["requests"] })
		.output(email)
		.run(() => {
			throw refuse("Not found", { reason: "missing" });
		}),
};

export const workspaces = {
	list: query({ expose: { client: true }, reads: ["workspaces"] })
		.output(z.array(z.object({ name: z.string(), meta: z.string() })))
		.run(() => []),
};
