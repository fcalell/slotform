import { join, relative } from "node:path";
import { satisfies, validRange } from "semver";
import type { ValidationError } from "../config.ts";
import { type Manifest, readManifest } from "./manifest.ts";
import { installedRoot } from "./package-info.ts";
import { isSlotformPackage, slotformEdges } from "./slotform-packages.ts";

/** One package the project resolves: the only copy of it, what its manifest says and how the app reaches it. */
export interface PackageNode {
	readonly name: string;
	readonly root: string;
	readonly manifest: Manifest;
	readonly chain: readonly string[];
	readonly required: boolean;
}

export interface PackageGraph {
	readonly nodes: readonly PackageNode[];
	readonly problems: readonly ValidationError[];
}

const APP = "app";
const REINSTALL =
	"Run `pnpm install`; if it stays, remove node_modules and pnpm-lock.yaml and install again.";

function optionalEdges(manifest: Manifest): string[] {
	return Object.keys(manifest.peerDependencies ?? {}).filter(
		(name) =>
			isSlotformPackage(name) &&
			manifest.peerDependenciesMeta?.[name]?.optional === true,
	);
}

export function resolvePackages(
	dir: string,
	names: Iterable<string>,
): PackageGraph {
	const byRoot = new Map<string, PackageNode>();
	const missing = new Map<string, readonly string[]>();
	const optional: { name: string; node: PackageNode }[] = [];
	const visit = (
		name: string,
		from: string,
		chain: readonly string[],
		required: boolean,
	): void => {
		const root = installedRoot(name, from);
		if (root === null) {
			if (required && !missing.has(name)) missing.set(name, chain);
			return;
		}
		if (byRoot.has(root)) return;
		const manifest = readManifest(join(root, "package.json"));
		const node = { name, root, manifest, chain: [...chain, name], required };
		byRoot.set(root, node);
		for (const dep of slotformEdges(manifest)) {
			visit(dep, root, node.chain, required);
		}
		for (const dep of optionalEdges(manifest)) {
			optional.push({ name: dep, node });
		}
	};
	for (const name of names) visit(name, dir, [APP], true);
	for (const { name, node } of optional) {
		visit(name, node.root, node.chain, false);
	}
	const nodes = [...byRoot.values()];
	return {
		nodes,
		get problems() {
			return [
				...[...missing].map(([name, chain]) => ({
					plugin: chain.at(-1) ?? APP,
					message: `${name} is required and not installed`,
					chain: [...chain, name],
					fix: REINSTALL,
				})),
				...duplicates(dir, nodes),
				...nodes.filter((node) => node.required).flatMap(peerProblems),
			];
		},
	};
}

function duplicates(
	dir: string,
	nodes: readonly PackageNode[],
): ValidationError[] {
	const copies = Map.groupBy(nodes, (node) => node.name);
	return [...copies].flatMap(([name, found]) =>
		found.length === 1
			? []
			: [
					{
						plugin: name,
						message: `${found.length} copies of ${name} are installed, and each keeps its own plugin slots: ${found
							.map(
								(node) =>
									`${node.manifest.version ?? "?"} at ${relative(dir, node.root) || "."} (${node.chain.join(" -> ")})`,
							)
							.join("; ")}`,
						fix: "Give every Slotform package one version and one set of peers (`pnpm why` names what differs), then install again.",
					},
				],
	);
}

function peerProblems(node: PackageNode): ValidationError[] {
	const { peerDependencies, peerDependenciesMeta, version } = node.manifest;
	return Object.entries(peerDependencies ?? {}).flatMap(([name, range]) => {
		if (peerDependenciesMeta?.[name]?.optional) return [];
		const root = installedRoot(name, node.root);
		const chain = [...node.chain, name];
		if (root === null) {
			return isSlotformPackage(name)
				? []
				: [
						{
							plugin: node.name,
							message: `${node.name} requires its peer ${name} ${range}, which is not installed`,
							chain,
							fix: `Add ${name} to the app: \`pnpm add ${name}@"${range}"\`.`,
						},
					];
		}
		const installed = readManifest(join(root, "package.json")).version;
		return installed === undefined ||
			validRange(range) === null ||
			satisfies(installed, range, { includePrerelease: true })
			? []
			: [
					{
						plugin: node.name,
						message: `${node.name} ${version ?? ""} works with ${name} ${range}, but ${installed} is installed`,
						chain,
						fix: `Install ${name} in ${range}, or a ${node.name} made for ${name} ${installed}.`,
					},
				];
	});
}
