import { pluginPackage } from "./first-party.ts";
import { cliManifest } from "./manifest.ts";

export const PACKAGE_MANAGER = "pnpm@11.28.4";

export const SLOTFORM_PACKAGES = {
	"@slotform/cli": {
		dir: "packages/cli",
		dependencies: [],
	},
	"@slotform/typescript-config": {
		dir: "packages/typescript-config",
		dependencies: [],
	},
	"@slotform/biome-config": { dir: "packages/biome-config", dependencies: [] },
	"@slotform/ui-core": { dir: "packages/ui-core", dependencies: [] },
	"@slotform/api": { dir: "plugins/api", dependencies: ["@slotform/cli"] },
	"@slotform/auth": {
		dir: "plugins/auth",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/cloudflare",
			"@slotform/db",
			"@slotform/react",
			"@slotform/screens",
		],
		builds: { "@prisma/client": false, "better-sqlite3": true },
	},
	"@slotform/cloudflare": {
		dir: "plugins/cloudflare",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/screens",
			"@slotform/vite",
		],
		builds: { esbuild: true, workerd: true },
	},
	"@slotform/db": {
		dir: "plugins/db",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/cloudflare",
			"@slotform/node",
			"@slotform/screens",
		],
		builds: { esbuild: true },
	},
	"@slotform/expo": {
		dir: "plugins/expo",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/cloudflare",
			"@slotform/ui-core",
		],
		builds: { "dtrace-provider": false, protobufjs: false },
	},
	"@slotform/node": {
		dir: "plugins/node",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/query",
			"@slotform/screens",
			"@slotform/vite",
			"@slotform/ui-core",
		],
		builds: { esbuild: true },
	},
	"@slotform/query": {
		dir: "plugins/query",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/react",
			"@slotform/vite",
			"@slotform/ui-core",
		],
	},
	"@slotform/react": {
		dir: "plugins/react",
		dependencies: ["@slotform/cli", "@slotform/vite"],
	},
	"@slotform/react-ui": {
		dir: "plugins/react-ui",
		dependencies: [
			"@slotform/cli",
			"@slotform/react",
			"@slotform/screens",
			"@slotform/vite",
			"@slotform/ui-core",
		],
	},
	"@slotform/screens": {
		dir: "plugins/screens",
		dependencies: [
			"@slotform/cli",
			"@slotform/api",
			"@slotform/query",
			"@slotform/react",
			"@slotform/vite",
			"@slotform/ui-core",
		],
		builds: { msw: false },
	},
	"@slotform/vite": {
		dir: "plugins/vite",
		dependencies: ["@slotform/cli", "@slotform/api"],
	},
} as const satisfies Record<
	string,
	{
		dir: string;
		dependencies: readonly string[];
		builds?: Readonly<Record<string, boolean>>;
	}
>;

export type SlotformPackage = keyof typeof SLOTFORM_PACKAGES;

export function isSlotformPackage(name: string): name is SlotformPackage {
	return Object.hasOwn(SLOTFORM_PACKAGES, name);
}

export function slotformClosure(
	names: Iterable<SlotformPackage>,
): SlotformPackage[] {
	const seen = new Set<SlotformPackage>();
	const visit = (name: SlotformPackage): void => {
		if (seen.has(name)) return;
		seen.add(name);
		for (const dep of SLOTFORM_PACKAGES[name].dependencies) visit(dep);
	};
	for (const name of names) visit(name);
	return [...seen].sort();
}

export function slotformSpec(): string {
	return `^${cliManifest.version}`;
}

export function slotformPluginSpecs(
	plugins: Iterable<string>,
): Record<string, string> {
	const specs: Record<string, string> = {};
	for (const name of plugins) {
		const pkgName = pluginPackage(name);
		if (isSlotformPackage(pkgName)) specs[pkgName] = slotformSpec();
	}
	return specs;
}
