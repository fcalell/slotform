import type { EnvSpec } from "@slotform/api/types";
import type { ClientRouting } from "@slotform/vite";
import { z } from "zod";

export const cloudflareOptionsSchema = z
	.object({
		/** Attach the app domain as a Cloudflare Custom Domain on production deploys. */
		customDomain: z.boolean().optional(),
	})
	.optional();

export type CloudflareOptions = z.infer<typeof cloudflareOptionsSchema>;

export type WranglerBindingSpec =
	| {
			kind: "d1";
			binding: string;
			databaseName: string;
			databaseId: string;
			migrationsDir?: string;
	  }
	| { kind: "kv"; binding: string; id: string }
	| { kind: "r2"; binding: string; bucketName: string }
	| { kind: "analytics_engine"; binding: string; dataset: string }
	| {
			kind: "rate_limiter";
			binding: string;
			simple: { limit: number; period: number };
	  }
	| {
			kind: "queue";
			binding: string;
			queue: string;
			consumer?: {
				maxBatchSize: number;
				maxBatchTimeout: number;
				maxRetries: number;
			};
	  }
	| { kind: "var"; name: string; value: string };

export interface CodegenWranglerPayload {
	bindings: WranglerBindingSpec[];
	secrets: EnvSpec[];
	compatibilityDate: string;
	compatibilityFlags: string[];
	client: { directory: string; routing: ClientRouting } | null;
	customDomain?: string;
	routePrefixes: string[];
	worker: WorkerHandlers | null;
	serve?: ServeConfig;
}

export interface WorkerHandlers {
	queue: boolean;
	scheduled: boolean;
}

export interface ServeConfig {
	main: string;
	clientDir: string | null;
}
