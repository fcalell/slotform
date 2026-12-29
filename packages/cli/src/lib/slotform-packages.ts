import { cliManifest, type Manifest } from "./manifest.ts";

export const PACKAGE_MANAGER = "pnpm@11.28.4";

export const SLOTFORM_BUILDS: Readonly<Record<string, boolean>> =
	cliManifest.slotform.allowBuilds;

export type SlotformPackage = `@slotform/${string}`;

export function isSlotformPackage(name: string): name is SlotformPackage {
	return name.startsWith("@slotform/");
}

export function slotformEdges(manifest: Manifest): SlotformPackage[] {
	const optional = manifest.peerDependenciesMeta ?? {};
	return [
		...Object.keys(manifest.dependencies ?? {}),
		...Object.keys(manifest.peerDependencies ?? {}).filter(
			(name) => !optional[name]?.optional,
		),
	].filter(isSlotformPackage);
}

export function slotformClosure(
	names: Iterable<SlotformPackage>,
	manifestOf: (name: SlotformPackage) => Manifest,
): SlotformPackage[] {
	const seen = new Set<SlotformPackage>();
	const visit = (name: SlotformPackage): void => {
		if (seen.has(name)) return;
		seen.add(name);
		for (const dep of slotformEdges(manifestOf(name))) visit(dep);
	};
	for (const name of names) visit(name);
	return [...seen].sort();
}

export function slotformSpec(): string {
	return `^${cliManifest.version}`;
}

export function pluginSpecs(
	packages: Iterable<string>,
	source: string,
): Record<string, string> {
	return Object.fromEntries(
		[...packages].map((name) => [
			name,
			isSlotformPackage(name) ? source : "latest",
		]),
	);
}
