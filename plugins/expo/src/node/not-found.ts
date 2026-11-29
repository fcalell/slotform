import { readdirSync } from "node:fs";
import { join } from "node:path";

const OWN = /^\+not-found\.[cm]?[jt]sx?$/;

export const NOT_FOUND_FILE = "+not-found.tsx";

export function hasNotFoundRoute(root: string, appDir: string): boolean {
	try {
		return readdirSync(join(root, appDir)).some((name) => OWN.test(name));
	} catch (err) {
		const code = err instanceof Error && "code" in err ? err.code : undefined;
		if (code === "ENOENT" || code === "ENOTDIR") return false;
		throw err;
	}
}

export function notFoundRouteSource(module: string): string {
	return [
		"// Slotform's page for an address no route serves, written once while this file is absent.",
		"// Replace it with your own route to draw another page; delete it and `slotform generate` writes it again.",
		`export { default } from ${JSON.stringify(module)};`,
		"",
	].join("\n");
}
