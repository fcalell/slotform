import { procedure } from "virtual:slotform-procedure";
import { refuse } from "@slotform/api/operation";
import { z } from "@slotform/api/schema";

const email = z.object({ email: z.string() });

export const account = {
	request: procedure({ expose: { client: true }, reads: ["requests"] })
		.output(email)
		.query(() => {
			throw refuse("Not found", { reason: "missing" });
		}),
};

export const workspaces = {
	list: procedure({ expose: { client: true }, reads: ["workspaces"] })
		.output(z.array(z.object({ name: z.string(), meta: z.string() })))
		.query(() => []),
};
