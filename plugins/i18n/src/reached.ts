import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { parseSync } from "oxc-parser";

const SOURCES = "**/*.{ts,tsx,js,jsx}";
const ENDINGS = ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"];
const isSource = (path: string): boolean =>
	/(?<!\.d)\.[jt]sx?$/.test(path) &&
	!path.includes(`${sep}node_modules${sep}`) &&
	!path.includes(`${sep}dist${sep}`) &&
	existsSync(path);

function sourceOf(name: string, from: string): string | undefined {
	if (name.startsWith("."))
		return ENDINGS.map(
			(ending) => `${resolve(dirname(from), name)}${ending}`,
		).find(isSource);
	try {
		const found = realpathSync(createRequire(from).resolve(name));
		return isSource(found) ? found : undefined;
	} catch {
		return undefined;
	}
}

function loadedBy(path: string): string[] {
	const { module } = parseSync(path, readFileSync(path, "utf8"));
	return [
		...module.staticImports.flatMap(({ moduleRequest, entries }) =>
			entries.length > 0 && entries.every(({ isType }) => isType)
				? []
				: [moduleRequest.value],
		),
		...module.staticExports.flatMap(({ entries }) =>
			entries.flatMap(({ moduleRequest, isType }) =>
				moduleRequest && !isType ? [moduleRequest.value] : [],
			),
		),
	];
}

/** Lists the source modules outside `folder` that its modules load, also those of workspace packages that run from source, relative to `root`. */
export function reachedFrom(
	root: string,
	folder: string,
	except?: string,
): string[] {
	const from = `${join(root, folder)}${sep}`;
	const left = except && `${join(root, except)}${sep}`;
	const waiting = globSync(join(from, SOURCES)).filter(
		(path) => !left || !path.startsWith(left),
	);
	const seen = new Set(waiting);
	for (const path of waiting)
		for (const name of loadedBy(path)) {
			const found = sourceOf(name, path);
			if (!found || seen.has(found)) continue;
			seen.add(found);
			waiting.push(found);
		}
	return [...seen]
		.filter((path) => !path.startsWith(from))
		.map((path) => relative(root, path))
		.sort();
}
