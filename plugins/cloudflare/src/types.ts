import type { EnvSpec } from "@slotform/api/types";
import { z } from "zod";

export const cloudflareOptionsSchema = z.object({}).optional();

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
	clientDir: string | null;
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
