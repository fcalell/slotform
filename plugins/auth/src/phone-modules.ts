import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const manifest = z.object({
	name: z.string().optional(),
	peerDependencies: z.record(z.string(), z.string()).optional(),
});

function phoneModules(): string[] {
	for (
		let dir = dirname(
			fileURLToPath(import.meta.resolve("@better-auth/expo/client")),
		);
		dirname(dir) !== dir;
		dir = dirname(dir)
	) {
		const path = join(dir, "package.json");
		if (!existsSync(path)) continue;
		const pkg = manifest.parse(JSON.parse(readFileSync(path, "utf8")));
		if (pkg.name !== "@better-auth/expo") continue;
		return Object.keys(pkg.peerDependencies ?? {}).filter((name) =>
			name.startsWith("expo-"),
		);
	}
	throw new Error("auth: @better-auth/expo has no package manifest.");
}

writeFileSync(
	new URL("./phone-modules.json", import.meta.url),
	JSON.stringify(phoneModules()),
);
