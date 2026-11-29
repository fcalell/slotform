import type { ProviderSpec, TsImportSpec } from "@slotform/cli/ast";
import { z } from "zod";

const expoConfigPluginSchema = z.object({
	name: z.string().min(1),
	options: z.record(z.string(), z.unknown()).optional(),
});
const configPluginSchema = expoConfigPluginSchema.extend({
	dependencies: z.record(z.string(), z.string()).optional(),
});

const minNativeBuildSchema = z.object({
	ios: z.number().int().min(0).optional(),
	android: z.number().int().min(0).optional(),
});

export const expoOptionsSchema = z.object({
	port: z.number().int().min(1).max(65535).optional(),
	minNativeBuild: minNativeBuildSchema.optional(),
	appStoreId: z.number().int().positive().optional(),
	routes: z
		.union([
			z.literal(false),
			z.object({
				appDir: z.string().min(1, "appDir cannot be empty").optional(),
			}),
		])
		.optional(),
	scheme: z.string().min(1).optional(),
	easProfiles: z.array(z.string().min(1)).min(1).optional(),
	updateChannel: z.string().min(1).optional(),
	configPlugins: z.array(configPluginSchema).optional(),
});

export type ExpoOptions = z.input<typeof expoOptionsSchema>;

export interface MetroRequireSpec {
	names: string[];
	module: string;
}

export interface MetroWrapperSpec {
	callee: string;
	options?: Record<string, unknown>;
	order?: number;
}

export interface CodegenMetroPayload {
	requires: MetroRequireSpec[];
	wrappers: MetroWrapperSpec[];
}

export type ExpoConfigPlugin = z.infer<typeof expoConfigPluginSchema>;

export interface CodegenExpoConfigPayload {
	name: string;
	slug: string;
	scheme: string;
	bundleIdentifier: string;
	androidPackage: string;
	appStoreId: number | undefined;
	plugins: ExpoConfigPlugin[];
}

export interface CodegenEntryPayload {
	imports: TsImportSpec[];
	providers: ProviderSpec[];
	appContextPath: string | null;
}
