import type { WorkerExport } from "@slotform/api/runtime";

export type NodeWorker = Pick<
	WorkerExport,
	| "fetch"
	| "checkEnv"
	| "jobContext"
	| "callByName"
	| "exposed"
	| "callAs"
	| "mcp"
>;
