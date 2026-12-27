import { join } from "node:path";
import { minVersion, Range, validRange } from "semver";
import { cliSlots } from "./cli-slots.ts";
import { SlotformError } from "./errors.ts";
import { namedSlotformPackages, slotformWorkspaceRoot } from "./install.ts";
import { type Manifest, readManifest } from "./manifest.ts";
import { resolvePackages } from "./package-graph.ts";
import type { Project } from "./project.ts";
import { isSlotformPackage, pluginSpecs } from "./slotform-packages.ts";

interface PluginDependencies {
	dependencies: Record<string, string>;
	devDependencies: Record<string, string>;
}

export async function pluginDependencies(
	{ graph, packages, root, env }: Project,
	added: readonly string[],
): Promise<PluginDependencies> {
	const [deps, devDependencies] = await Promise.all([
		graph.resolve(cliSlots.initDeps),
		graph.resolve(cliSlots.initDevDeps),
	]);
	const peers = requiredPeers(
		packages.filter((node) => node.required).map((node) => node.manifest),
		{
			...deps,
			...devDependencies,
		},
	);
	const dependencies = { ...peers, ...deps, ...pluginSpecs(added) };
	if (slotformWorkspaceRoot(root, env) === null) {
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
	manifests: readonly Manifest[],
	explicit: Readonly<Record<string, string>>,
): Record<string, string> {
	const peers: Record<string, string> = {};
	for (const manifest of manifests) {
		for (const [name, range] of Object.entries(
			manifest.peerDependencies ?? {},
		)) {
			if (manifest.peerDependenciesMeta?.[name]?.optional) continue;
			if (isSlotformPackage(name)) continue;
			if (Object.hasOwn(explicit, name)) continue;
			const prior = peers[name];
			if (prior === undefined || prior === range) {
				peers[name] = range;
				continue;
			}
			const common = new Set<string>();
			if (validRange(prior) && validRange(range)) {
				for (const left of new Range(prior).set) {
					for (const right of new Range(range).set) {
						const both =
							[...left, ...right]
								.map((c) => c.value)
								.join(" ")
								.trim() || "*";
						if (minVersion(both)) common.add(both);
					}
				}
			}
			if (common.size === 0)
				throw new SlotformError(
					`No shared version of ${name} satisfies ${prior} and ${range} (required by ${manifest.name}).`,
					"PEER_CONFLICT",
				);
			peers[name] = [...common].join(" || ");
		}
	}
	return peers;
}

export function droppedPeers(
	manifests: readonly Manifest[],
	remaining: readonly Manifest[],
): string[] {
	const kept = requiredPeers(remaining, {});
	return Object.keys(requiredPeers(manifests, {})).filter(
		(name) => !Object.hasOwn(kept, name),
	);
}

export function appClosureManifests(
	dir: string,
	plugins: readonly string[],
	without: readonly string[] = [],
): Manifest[] {
	const { nodes } = resolvePackages(
		dir,
		[
			...namedSlotformPackages(readManifest(join(dir, "package.json"))),
			...plugins.filter((name) => !name.startsWith(".")),
		].filter((name) => !without.includes(name)),
	);
	return nodes.filter((node) => node.required).map((node) => node.manifest);
}
