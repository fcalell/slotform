import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { z } from "zod";

const nodeListenerSchema = z.object({
	port: z.number().int().min(1).max(65535),
	host: z.string().min(1).optional(),
	originVar: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
});

export type NodeListenerOptions = z.output<typeof nodeListenerSchema>;

const drainSchema = z.number().int().positive().default(10_000);

const onPort = z
	.never({ error: "needs a port, and `listen: false` opens none" })
	.optional();

const listeningSchema = z
	.object({
		listen: z.undefined().optional(),
		port: z.number().int().min(1).max(65535).default(8788),
		host: z.string().min(1).optional(),
		listeners: z
			.record(z.string().regex(/^[a-z][a-z0-9-]*$/), nodeListenerSchema)
			.default({}),
		bounds: z
			.object({
				body: z
					.number()
					.int()
					.positive()
					.default(16 * 1024 * 1024),
				streamed: z.array(z.string().regex(/^\/[^?#]+$/)).default([]),
				drain: drainSchema,
			})
			.prefault({}),
	})
	.superRefine((options, ctx) => {
		const ports = new Set([options.port]);
		for (const [name, listener] of Object.entries(options.listeners)) {
			if (ports.has(listener.port)) {
				ctx.addIssue({
					code: "custom",
					path: ["listeners", name, "port"],
					message: `listener "${name}" takes port ${listener.port}, which another listener holds`,
				});
			}
			ports.add(listener.port);
		}
	});

const portlessSchema = z.object({
	listen: z.literal(false),
	port: onPort,
	host: onPort,
	listeners: onPort,
	bounds: z
		.object({
			body: onPort,
			streamed: onPort,
			drain: drainSchema,
		})
		.prefault({}),
});

export const nodeOptionsSchema = z.discriminatedUnion("listen", [
	listeningSchema,
	portlessSchema,
]);

export type NodeOptions = z.input<typeof nodeOptionsSchema>;
export type NodeOptionsResolved = z.output<typeof nodeOptionsSchema>;

export interface ServiceEntry extends ServerEntry {
	name: string;
}

export interface ServerEntry {
	imports: TsImportSpec[];
	expression: TsExpression;
}

export interface BootEntry {
	name: string;
	imports?: TsImportSpec[];
	boot?: (copied: (to: string) => TsExpression) => TsExpression;
	copy?: BootCopy[];
}

export interface BootCopy {
	from: string;
	to: string;
	only?: (path: string) => boolean;
}

/** Where the server listens, and how much it takes from one request. */
export interface ServerListen {
	port: number;
	host: string | null;
	listeners: Record<string, NodeListenerOptions>;
	body: number;
	streamed: string[];
}

export interface CodegenServerPayload {
	http:
		| (ServerListen & {
				upgrade: ServerEntry | null;
				origins: string[];
				workerPaths: string[];
				staticRoot: string | null;
				clientHeaders: Record<string, string>;
		  })
		| null;
	drain: number;
	hasWorker: boolean;
	hasConsumerServices: boolean;
	services: ServiceEntry[];
	workerFile?: string;
	boot: BootEntry[];
	bundle: boolean;
}
