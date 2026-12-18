import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import type { TsExpression } from "@slotform/cli/ast";

export const ROUTE_TREE = `${GENERATED_DIR}/routeTree.gen.ts`;

function besideConfig(path: string): TsExpression {
	return {
		kind: "call",
		callee: { kind: "identifier", name: "fileURLToPath" },
		args: [
			{
				kind: "new",
				callee: { kind: "identifier", name: "URL" },
				args: [
					{ kind: "string", value: path },
					{
						kind: "member",
						object: { kind: "identifier", name: "import.meta" },
						property: "url",
					},
				],
			},
		],
	};
}

export function routerPaths(dir: string): {
	routesDirectory: TsExpression;
	generatedRouteTree: TsExpression;
} {
	return {
		routesDirectory: besideConfig(`../${dir}`),
		generatedRouteTree: besideConfig("./routeTree.gen.ts"),
	};
}

export async function generateRouteTree(
	cwd: string,
	dir: string,
): Promise<string> {
	const { Generator, getConfig } = await import(
		"@tanstack/router-generator"
	).catch((cause: unknown) => {
		throw new Error(
			"@tanstack/router-generator is not installed: `slotform generate` writes the route tree with it. Add it to the app's devDependencies (`pnpm add -D @tanstack/router-generator`).",
			{ cause },
		);
	});
	const root = join(cwd, GENERATED_DIR);
	const config = getConfig(
		{
			target: "react",
			disableLogging: true,
			routesDirectory: join(cwd, dir),
			generatedRouteTree: join(cwd, ROUTE_TREE),
		},
		root,
	);
	await new Generator({ config, root }).run();
	return readFile(join(cwd, ROUTE_TREE), "utf8");
}

export const ROUTES_DTS = `import type { createRouter } from "@tanstack/react-router";
import type { routeTree } from "./routeTree.gen.ts";

declare module "@tanstack/react-router" {
	interface Register {
		router: ReturnType<typeof createRouter<typeof routeTree>>;
	}
}
`;

const ROUTE_FILE = /\.(tsx|ts|jsx|js)$/;

function tokens(path: string): string[] {
	const out: string[] = [];
	let current = "";
	let escaped = false;
	for (const char of path.replace(ROUTE_FILE, "")) {
		if (char === "[") escaped = true;
		else if (char === "]") escaped = false;
		else if (!escaped && (char === "/" || char === ".")) {
			out.push(current);
			current = "";
		} else current += char;
	}
	out.push(current);
	return out;
}

function firstSegment(path: string): string | null {
	for (const token of tokens(path)) {
		if (token.startsWith("-") || token === "__root") return null;
		if (token.startsWith("_") || /^\(.*\)$/.test(token)) continue;
		if (token === "index" || token === "route" || token === "lazy") {
			return null;
		}
		if (token.startsWith("$") || token.startsWith("{")) return null;
		return token.replace(/_$/, "");
	}
	return null;
}

export function topLevelSegments(cwd: string, dir: string): string[] {
	const abs = join(cwd, dir);
	if (!existsSync(abs)) return [];
	const segments = new Set<string>();
	for (const file of readdirSync(abs, { recursive: true, encoding: "utf8" })) {
		if (!ROUTE_FILE.test(file)) continue;
		const segment = firstSegment(file.replaceAll("\\", "/"));
		if (segment) segments.add(segment);
	}
	return [...segments].sort();
}
