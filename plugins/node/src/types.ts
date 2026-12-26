import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { z } from "zod";

const nodeListenerSchema = z.object({
	port: z.number().int().min(1).max(65535),
	host: z.string().min(1).optional(),
	originVar: z.string().regex(/^[A-Za-z_][A-Za-z0-9_]*$/),
});

export type NodeListenerOptions = z.output<typeof nodeListenerSchema>;

export const nodeOptionsSchema = z
	.object({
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
				frame: z
					.number()
					.int()
					.positive()
					.default(1024 * 1024),
				drain: z.number().int().positive().default(10_000),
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

export type NodeOptions = z.input<typeof nodeOptionsSchema>;
export type NodeOptionsResolved = z.output<typeof nodeOptionsSchema>;

export interface ServiceEntry {
	name: string;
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

export type ServerBounds = NodeOptionsResolved["bounds"];

export interface CodegenServerPayload {
	port: number;
	host: string | null;
	origins: string[];
	listeners: Record<string, NodeListenerOptions>;
	bounds: ServerBounds;
	hasWorker: boolean;
	workerPaths: string[];
	staticRoot: string | null;
	clientHeaders: Record<string, string>;
	hasConsumerServices: boolean;
	services: ServiceEntry[];
	workerFile?: string;
	boot: BootEntry[];
	bundle: boolean;
}
