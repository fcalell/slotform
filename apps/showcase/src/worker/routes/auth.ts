import { procedure } from "virtual:slotform-procedure";
import { z } from "@slotform/api/schema";

const email = z.object({ email: z.string().min(1) });

export const auth = {
	signIn: {
		sendOtp: procedure({ expose: { client: true }, writes: ["requests"] })
			.input(email)
			.output(email)
			.mutation(({ input }) => input),

		verifyOtp: procedure({ expose: { client: true }, writes: ["requests"] })
			.input(email.extend({ code: z.string().length(6) }))
			.mutation(() => undefined),
	},
};
