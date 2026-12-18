import { BIOME_SPEC, TS_MORPH_SPEC, TYPESCRIPT_SPEC } from "../lib/manifest.ts";
import { PACKAGE_MANAGER, slotformSpec } from "../lib/slotform-packages.ts";

interface PackageJsonOptions {
	name: string;
	workspace: boolean;
}

export function packageJsonTemplate(options: PackageJsonOptions): string {
	const devDeps: Record<string, string> = {
		"@slotform/cli": slotformSpec(),
		"@slotform/typescript-config": slotformSpec(),
		typescript: TYPESCRIPT_SPEC,
		"ts-morph": TS_MORPH_SPEC,
	};
	if (!options.workspace) {
		devDeps["@slotform/biome-config"] = slotformSpec();
		devDeps["@biomejs/biome"] = BIOME_SPEC;
	}

	const pkg: Record<string, unknown> = {
		name: options.name,
		version: "0.0.0",
		private: true,
		type: "module",
	};
	if (!options.workspace) pkg.packageManager = PACKAGE_MANAGER;

	const scripts: Record<string, string> = {
		generate: "slotform generate",
		dev: "slotform dev",
		build: "slotform build",
		deploy: "slotform deploy",
		"check-types": "tsc -b",
	};
	if (!options.workspace) {
		scripts.lint = "biome check --write --unsafe";
		scripts.check = "pnpm check-types && biome check";
	}

	pkg.scripts = scripts;
	pkg.devDependencies = sortKeys(devDeps);

	return `${JSON.stringify(pkg, null, "\t")}\n`;
}

function sortKeys(obj: Record<string, string>): Record<string, string> {
	return Object.fromEntries(
		Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)),
	);
}
