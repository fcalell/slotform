import { mutation } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

const email = z.object({ email: z.string().min(1) });

export const auth = {
	signIn: {
		sendOtp: mutation({ expose: { client: true }, writes: ["requests"] })
			.input(email)
			.output(email)
			.run(({ input }) => input),

		verifyOtp: mutation({ expose: { client: true }, writes: ["requests"] })
			.input(email.extend({ code: z.string().length(6) }))
			.run(() => undefined),
	},
};
