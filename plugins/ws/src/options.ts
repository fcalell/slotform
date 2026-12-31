import { z } from "zod";

export const socketOptions = z.object({
	frame: z
		.number()
		.int()
		.positive()
		.default(1024 * 1024),
});
