import type { TsExpression, TsImportSpec } from "@slotform/cli/ast";
import { z } from "zod";

const restartPolicySchema = z.enum(["never", "on-crash", "always"]);

export const viteOptionsSchema = z.object({
	port: z.number().int().min(1).max(65535).optional(),
	restart: restartPolicySchema.optional(),
	maxRestarts: z.number().int().min(0).optional(),
});

export type ViteOptions = z.input<typeof viteOptionsSchema>;

export interface ServerProxyEntry {
	path: string;
	target: string;
	ws?: boolean;
}

export interface AppPlugin {
	call: TsExpression;
	imports: TsImportSpec[];
}

export interface ViteConfigValues {
	configImports: TsImportSpec[];
	pluginCalls: TsExpression[];
	resolveAliases: Array<{ find: string; replacement: string }>;
	resolveDedupe: string[];
	optimizeExclude: string[];
	devServerPort: number;
	outDir: string;
	serverProxy: ServerProxyEntry[];
	fsAllow: TsExpression[];
	watchIgnored: string[];
	clientHeaders: Record<string, string>;
}
