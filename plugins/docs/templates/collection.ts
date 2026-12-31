import { defineDocs } from "fumadocs-mdx/macro";
import { z } from "zod";

export const docs = defineDocs({
	dir: "../__CONTENT__",
	docs: {
		schema: z.object({
			title: z.string().trim().min(1),
			description: z.string().trim().min(1),
		}),
	},
});
