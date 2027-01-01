import { MissingPluginError } from "./errors.ts";

export const PLUGIN_NAMES = [
	"cloudflare",
	"db",
	"auth",
	"api",
	"mcp",
	"query",
	"i18n",
	"node",
	"ws",
	"vite",
	"react",
	"react-ui",
	"docs",
	"expo",
	"screens",
] as const;

export function pluginPackage(name: string): string {
	return `@slotform/${name}`;
}

export function assertKnownPlugins(names: readonly string[]): void {
	const known = new Set<string>(PLUGIN_NAMES);
	const unknown = names.filter((n) => !known.has(n));
	if (unknown.length > 0) {
		throw new MissingPluginError(
			unknown.join(", "),
			`Unknown plugin(s): ${unknown.join(", ")}. Available: ${PLUGIN_NAMES.join(", ")}`,
		);
	}
}
