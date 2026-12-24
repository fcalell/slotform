import { readFileSync } from "node:fs";
import { z } from "zod";

const manifestSchema = z.looseObject({
	name: z.string().optional(),
	version: z.string().optional(),
	packageManager: z.string().optional(),
	dependencies: z.record(z.string(), z.string()).optional(),
	devDependencies: z.record(z.string(), z.string()).optional(),
	peerDependencies: z.record(z.string(), z.string()).optional(),
	peerDependenciesMeta: z
		.record(z.string(), z.looseObject({ optional: z.boolean().optional() }))
		.optional(),
});

export type Manifest = z.infer<typeof manifestSchema>;

export function readManifest(path: string): Manifest {
	const manifest: unknown = JSON.parse(readFileSync(path, "utf8"));
	manifestSchema.parse(manifest);
	return manifest as Manifest;
}

export const cliManifest = z
	.object({
		name: z.string(),
		version: z.string(),
		peerDependencies: z.looseObject({ "ts-morph": z.string() }),
		slotform: z.object({
			allowBuilds: z.record(z.string(), z.boolean()),
		}),
		devDependencies: z.looseObject({
			typescript: z.string(),
			"@types/node": z.string(),
			"@biomejs/biome": z.string(),
		}),
	})
	.parse(
		JSON.parse(
			readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
		),
	);

export const TS_MORPH_SPEC = cliManifest.peerDependencies["ts-morph"];

export const TYPESCRIPT_SPEC = cliManifest.devDependencies.typescript;
export const TYPES_NODE_SPEC = cliManifest.devDependencies["@types/node"];
export const BIOME_SPEC = cliManifest.devDependencies["@biomejs/biome"];
