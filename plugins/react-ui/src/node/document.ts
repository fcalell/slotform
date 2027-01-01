import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { build, type Plugin, transform } from "esbuild";
import { compile } from "tailwindcss";
import { LOOK_CSS } from "./codegen.ts";
import { fallbackFaces, heldFaces } from "./fonts.ts";
import { glyphModule, withGlyphs } from "./glyphs.ts";

const STDIN = "<stdin>";
const TARGET = ["chrome123", "firefox128", "safari17.5"];

/** What a page in a `Sandbox` runs and wears, each as one text for the page itself. */
export interface SealedDocument {
	script: string;
	style: string;
	/** What each file adds to the page, in bytes: the source with all that it imports, and the fonts. */
	adds: Readonly<Record<string, number>>;
}

/** The source of a page in a `Sandbox`. */
export interface SealedSource {
	/** The module that calls `seal`. */
	contents: string;
	/** The folder that its imports start from. */
	folder: string;
	plugins?: Plugin[];
	/** Rewrites a TypeScript file before it is bundled, such as the macro pass of a translated app. */
	compile?: (code: string, path: string) => Promise<string>;
}

const drawnIcon: Plugin = {
	name: "slotform:drawn-icon",
	setup(build) {
		build.onResolve({ filter: /^lucide-react$/ }, ({ resolveDir }) => ({
			path: "drawn-icon",
			namespace: "slotform",
			pluginData: resolveDir,
		}));
		build.onLoad(
			{ filter: /^drawn-icon$/, namespace: "slotform" },
			({ pluginData }) => ({
				contents:
					'export { default as Icon } from "lucide-react/dist/esm/Icon.mjs";',
				resolveDir: pluginData,
			}),
		);
	},
};

const glyphs = (compile: SealedSource["compile"]): Plugin => ({
	name: "slotform:glyphs",
	setup(build) {
		build.onResolve({ filter: /^slotform:glyph\// }, ({ path }) => ({
			path,
			namespace: "slotform:glyphs",
			sideEffects: true,
		}));
		build.onLoad(
			{ filter: /./, namespace: "slotform:glyphs" },
			async ({ path }) => ({
				contents: await glyphModule(path),
				resolveDir: import.meta.dirname,
			}),
		);
		build.onLoad({ filter: /\.tsx?$/, namespace: "file" }, async ({ path }) => {
			const source = readFileSync(path, "utf8");
			const code = compile ? await compile(source, path) : source;
			const contents = withGlyphs(code) ?? code;
			return contents === source
				? undefined
				: { contents, loader: path.endsWith("x") ? "tsx" : "ts" };
		});
	},
});

const MONO = ["code", "kbd", "pre", "samp"];

async function styleOf(
	script: string,
): Promise<Pick<SealedDocument, "style" | "adds">> {
	const require = createRequire(import.meta.url);
	const base = dirname(require.resolve("@slotform/react-ui/globals.css"));
	const { build: write } = await compile(LOOK_CSS.join("\n"), {
		base,
		loadStylesheet: async (id, from) => {
			const path = id.startsWith(".")
				? resolve(from, id)
				: require.resolve(id === "tailwindcss" ? "tailwindcss/index.css" : id);
			return {
				path,
				base: dirname(path),
				content: readFileSync(path, "utf8"),
			};
		},
	});
	const words = new Set(script.split(/[\s"'`]+/));
	const rules = write([...words]);
	const faces = heldFaces({
		mono:
			/\sfont-family: var\(--font-mono\)/.test(rules) ||
			MONO.some((element) => words.has(element)),
		italic: rules.includes("font-style: italic") || words.has("em"),
	});
	const { code } = await transform(
		[...faces.map(({ rule }) => rule), fallbackFaces(), rules].join("\n"),
		{ loader: "css", minify: true, target: TARGET },
	);
	return {
		style: code,
		adds: Object.fromEntries(
			faces.map(({ file, rule }) => [file, rule.length]),
		),
	};
}

/** Builds a page for a `Sandbox`: its script with all that it imports, and the rules that its classes need, with the fonts of the look inside. Its policy lets fonts load from `data:` alone. */
export async function sealedDocument({
	contents,
	folder,
	plugins = [],
	compile,
}: SealedSource): Promise<SealedDocument> {
	const { outputFiles, metafile } = await build({
		stdin: { contents, resolveDir: folder, loader: "tsx" },
		absWorkingDir: folder,
		bundle: true,
		write: false,
		metafile: true,
		format: "esm",
		minify: true,
		jsx: "automatic",
		legalComments: "none",
		logLevel: "silent",
		target: TARGET,
		conditions: ["sealed"],
		define: { "process.env.NODE_ENV": '"production"' },
		plugins: [drawnIcon, ...plugins, glyphs(compile)],
	});
	const script = outputFiles[0]?.text ?? "";
	const adds = Object.values(metafile.outputs).flatMap(({ inputs }) =>
		Object.entries(inputs).flatMap(([file, { bytesInOutput }]) =>
			file === STDIN ? [] : [[file, bytesInOutput] as const],
		),
	);
	const worn = await styleOf(script);
	return {
		script,
		style: worn.style,
		adds: { ...Object.fromEntries(adds), ...worn.adds },
	};
}
