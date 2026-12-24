import { join } from "node:path";
import { z } from "zod";
import { cliSlots } from "./cli-slots.ts";
import type { Graph } from "./graph.ts";
import { namedSlotformPackages, slotformWorkspaceRoot } from "./install.ts";
import { readManifest } from "./manifest.ts";
import { resolvePackages } from "./package-graph.ts";
import { isSlotformPackage, slotformPluginSpecs } from "./slotform-packages.ts";

interface PluginDependencies {
	dependencies: Record<string, string>;
	devDependencies: Record<string, string>;
}

const peerManifestSchema = z.object({
	name: z.string(),
	peerDependencies: z.record(z.string(), z.string()).optional(),
	peerDependenciesMeta: z
		.record(z.string(), z.object({ optional: z.boolean().optional() }))
		.optional(),
});

type PeerManifest = z.infer<typeof peerManifestSchema>;

export async function pluginDependencies(
	graph: Graph,
	packages: readonly string[],
	{
		dir,
		packagesDir,
		env,
	}: { dir: string; packagesDir: string; env: NodeJS.ProcessEnv },
): Promise<PluginDependencies> {
	const [deps, devDependencies] = await Promise.all([
		graph.resolve(cliSlots.initDeps),
		graph.resolve(cliSlots.initDevDeps),
	]);
	const peers = requiredPeers(appClosureManifests(packagesDir), {
		...deps,
		...devDependencies,
	});
	const dependencies = { ...peers, ...deps, ...slotformPluginSpecs(packages) };
	if (slotformWorkspaceRoot(dir, env) === null) {
		return { dependencies, devDependencies };
	}
	return {
		dependencies: inWorkspace(dependencies),
		devDependencies: inWorkspace(devDependencies),
	};
}

function inWorkspace(specs: Record<string, string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries(specs).map(([name, spec]) => [
			name,
			isSlotformPackage(name) ? "workspace:*" : spec,
		]),
	);
}

export function requiredPeers(
	manifests: readonly PeerManifest[],
	explicit: Readonly<Record<string, string>>,
): Record<string, string> {
	const peers: Record<string, string> = {};
	for (const manifest of manifests) {
		for (const [name, range] of Object.entries(
			manifest.peerDependencies ?? {},
		)) {
			if (manifest.peerDependenciesMeta?.[name]?.optional) continue;
			if (isSlotformPackage(name)) continue;
			if (Object.hasOwn(explicit, name) || Object.hasOwn(peers, name)) continue;
			peers[name] = range;
		}
	}
	return peers;
}

export function droppedPeers(
	manifests: readonly PeerManifest[],
	remaining: readonly PeerManifest[],
): string[] {
	const kept = requiredPeers(remaining, {});
	return Object.keys(requiredPeers(manifests, {})).filter(
		(name) => !Object.hasOwn(kept, name),
	);
}

export function appClosureManifests(
	dir: string,
	without: readonly string[] = [],
): PeerManifest[] {
	const { nodes } = resolvePackages(
		dir,
		namedSlotformPackages(readManifest(join(dir, "package.json"))).filter(
			(name) => !without.includes(name),
		),
	);
	return nodes
		.filter((node) => node.required)
		.map((node) => peerManifestSchema.parse(node.manifest));
}
