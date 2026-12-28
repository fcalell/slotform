import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export interface PublicPackage {
	dir: string;
	name: string;
	version: string;
}

export const ROOT = resolve(import.meta.dirname, "..");

export function publicPackages(root = ROOT): PublicPackage[] {
	return ["packages", "plugins"].flatMap((group) =>
		readdirSync(join(root, group)).flatMap((name) => {
			const dir = `./${group}/${name}`;
			const path = join(root, dir, "package.json");
			if (!existsSync(path)) return [];
			const manifest = JSON.parse(readFileSync(path, "utf8")) as {
				name: string;
				version: string;
				private?: boolean;
			};
			return manifest.private
				? []
				: [{ dir, name: manifest.name, version: manifest.version }];
		}),
	);
}
