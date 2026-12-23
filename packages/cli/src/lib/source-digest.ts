import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

export const SOURCE_DIGEST = "dist/.source-digest";

const BUILD_INPUTS = ["package.json", "tsconfig.json", "tsconfig.build.json"];

export function sourceDigest(dir: string): string {
	const sources = readdirSync(join(dir, "src"), {
		recursive: true,
		withFileTypes: true,
	})
		.filter((entry) => entry.isFile())
		.map((entry) => join(entry.parentPath, entry.name));
	const inputs = BUILD_INPUTS.map((name) => join(dir, name)).filter((path) =>
		existsSync(path),
	);
	const hash = createHash("sha256");
	for (const file of [...inputs, ...sources].sort()) {
		hash.update(relative(dir, file).split(sep).join("/"));
		hash.update("\0");
		hash.update(readFileSync(file));
		hash.update("\0");
	}
	return hash.digest("hex");
}
