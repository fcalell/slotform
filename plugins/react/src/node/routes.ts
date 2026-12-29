import { existsSync, readdirSync } from "node:fs";
import { readFile, stat, writeFile } from "node:fs/promises";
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
	const module = await routerGenerator();
	const { config, root } = routerConfig(module, cwd, dir);
	const tree = join(cwd, ROUTE_TREE);
	const { fs, written } = heldFs(tree);
	await new module.Generator({ config, root, fs }).run();
	return written.get(tree)?.content ?? readFile(tree, "utf8");
}

export function routesDts(isStatic: boolean): string {
	return `import type { createRouter } from "@tanstack/react-router";
import type { routeTree } from "./routeTree.gen.ts";

declare module "@tanstack/react-router" {${
		isStatic
			? `
	interface StaticDataRouteOption {
		/** Concrete URL paths to emit for this parameterized route. */
		staticPaths?: readonly string[];
	}
`
			: ""
	}
	interface Register {
		router: ReturnType<typeof createRouter<typeof routeTree${isStatic ? ', "always"' : ""}>>;
	}
}
`;
}

type GeneratorModule = typeof import("@tanstack/router-generator");

async function routerGenerator(): Promise<GeneratorModule> {
	return import("@tanstack/router-generator").catch((cause: unknown) => {
		throw new Error(
			"@tanstack/router-generator is not installed: `slotform generate` writes the route tree with it. Add it to the app's devDependencies (`pnpm add -D @tanstack/router-generator`).",
			{ cause },
		);
	});
}

function routerConfig(
	module: GeneratorModule,
	cwd: string,
	dir: string,
): { config: ReturnType<GeneratorModule["getConfig"]>; root: string } {
	const root = join(cwd, GENERATED_DIR);
	const config = module.getConfig(
		{
			target: "react",
			disableLogging: true,
			routesDirectory: join(cwd, dir),
			generatedRouteTree: join(cwd, ROUTE_TREE),
		},
		root,
	);
	return { config, root };
}

interface Written {
	content: string;
	mtimeMs: bigint;
}

type GeneratorFs = NonNullable<
	ConstructorParameters<GeneratorModule["Generator"]>[0]["fs"]
>;

function heldFs(tree?: string): {
	fs: GeneratorFs;
	written: ReadonlyMap<string, Written>;
} {
	const written = new Map<string, Written>();
	const owner = { uid: process.getuid?.() ?? 0, gid: process.getgid?.() ?? 0 };
	const fs: GeneratorFs = {
		stat: async (path) => {
			const held = written.get(path);
			if (held) return { mtimeMs: held.mtimeMs, mode: 0o100644, ...owner };
			const real = await stat(path, { bigint: true });
			return {
				mtimeMs: real.mtimeMs,
				mode: Number(real.mode),
				uid: Number(real.uid),
				gid: Number(real.gid),
			};
		},
		writeFile: async (path, content) => {
			written.set(path, { content, mtimeMs: process.hrtime.bigint() });
		},
		rename: async (from, to) => {
			const held = written.get(from);
			if (!held) throw new Error(`no pending write at ${from}`);
			written.delete(from);
			if (tree !== undefined && to !== tree) await writeFile(to, held.content);
			else written.set(to, held);
		},
		readFile: async (path) => {
			const held = written.get(path);
			if (held) {
				return { stat: { mtimeMs: held.mtimeMs }, fileContent: held.content };
			}
			try {
				const real = await stat(path, { bigint: true });
				return {
					stat: { mtimeMs: real.mtimeMs },
					fileContent: await readFile(path, "utf8"),
				};
			} catch (error) {
				if (
					error instanceof Error &&
					"code" in error &&
					error.code === "ENOENT"
				)
					return "file-not-existing";
				throw error;
			}
		},
		chmod: async () => {},
		chown: async () => {},
	};
	return { fs, written };
}

async function routeTreePaths(cwd: string, dir: string): Promise<string[]> {
	const abs = join(cwd, dir);
	if (!existsSync(abs) || !readdirSync(abs).some((f) => ROOT_ROUTE.test(f))) {
		return [];
	}
	const module = await routerGenerator();
	const generator = new module.Generator({
		...routerConfig(module, cwd, dir),
		fs: heldFs().fs,
	});
	await generator.run();
	const crawl = await generator.getCrawlingResult();
	return (crawl?.acc.routeNodes ?? []).map((node) =>
		module.inferFullPath(node),
	);
}

const ROOT_ROUTE = /^__root\.(tsx|ts|jsx|js)$/;

function firstSegment(fullPath: string): string | null {
	const segment = fullPath.split("/").find((part) => part !== "");
	if (!segment || segment.startsWith("$") || segment.startsWith("{")) {
		return null;
	}
	return segment;
}

export async function topLevelSegments(
	cwd: string,
	dir: string,
): Promise<string[]> {
	const segments = new Set<string>();
	for (const fullPath of await routeTreePaths(cwd, dir)) {
		const segment = firstSegment(fullPath);
		if (segment) segments.add(segment);
	}
	return [...segments].sort();
}
