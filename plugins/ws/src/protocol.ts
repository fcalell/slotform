import { z } from "zod";

export type MessageSchemas = Record<string, z.ZodType>;

export interface ChannelDef<
	S extends MessageSchemas = MessageSchemas,
	C extends MessageSchemas = MessageSchemas,
> {
	name: string;
	server: S;
	client: C;
}

/** Define a named channel with the schemas each end sends. */
export function defineChannel<
	S extends MessageSchemas,
	C extends MessageSchemas,
>(name: string, shape: { server: S; client: C }): ChannelDef<S, C> {
	return { name, ...shape };
}

export const AUTHORITY_LOST = { code: 1008, reason: "authority lost" };

export const clientFrameSchema = z.union([
	z.object({ t: z.literal("ping") }),
	z.object({ t: z.literal("sub"), ch: z.string() }),
	z.object({ t: z.literal("unsub"), ch: z.string() }),
	z.object({
		t: z.literal("msg"),
		ch: z.string(),
		type: z.string(),
		payload: z.unknown(),
	}),
]);
export type ClientFrame = z.infer<typeof clientFrameSchema>;

export const serverFrameSchema = z.union([
	z.object({ t: z.literal("pong") }),
	z.object({
		t: z.literal("msg"),
		ch: z.string(),
		type: z.string(),
		payload: z.unknown(),
	}),
]);
export type ServerFrame = z.infer<typeof serverFrameSchema>;

type Opening<S extends MessageSchemas> = {
	[T in keyof S & string]: { type: T; payload: z.input<S[T]> };
}[keyof S & string];

export type Snapshots<D extends Record<string, ChannelDef>> = {
	[K in keyof D]:
		| ("snapshot" extends keyof D[K]["server"]
				? z.input<D[K]["server"]["snapshot"]>
				: never)
		| Opening<D[K]["server"]>;
};
