import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { FILES } from "../ui/lib/glyph-files.ts";
import { fetchGlyph } from "../ui/lib/glyphs/set.ts";

const MARK = "\0";
const ASKED = "slotform:glyph/";
const STORE = fileURLToPath(
	new URL("../../src/ui/lib/glyph.ts", import.meta.url),
);
const SOURCE = /\.tsx?(\?|$)/;
const NAMED = /"([A-Z][A-Za-z0-9]*)"/g;

/** The code with an import of each icon that it names, or nothing where it names none. */
export function withGlyphs(code: string): string | undefined {
	const names = new Set(
		[...code.matchAll(NAMED)].flatMap(([, name]) =>
			name !== undefined && FILES.has(name) ? [name] : [],
		),
	);
	if (names.size === 0) return undefined;
	const carried = [...names].map(
		(name) => `import ${JSON.stringify(ASKED + name)};`,
	);
	return `${code}\n${carried.join("\n")}\n`;
}

/** The module behind such an import, which hands the icon to the page. */
export async function glyphModule(asked: string): Promise<string> {
	const name = asked.slice(ASKED.length);
	const data = await fetchGlyph(name as Parameters<typeof fetchGlyph>[0]);
	return `import { addGlyph } from ${JSON.stringify(STORE)};\naddGlyph(${JSON.stringify(name)}, ${JSON.stringify(data)});\n`;
}

/** Every icon that the code names travels with it, so it is there in the first frame. */
export function glyphsPlugin(): Plugin {
	return {
		name: "slotform:glyphs",
		enforce: "pre",
		config: () => ({
			build: {
				rolldownOptions: {
					output: {
						codeSplitting: {
							groups: [{ name: "glyphs", test: /slotform:glyph\// }],
						},
					},
				},
			},
		}),
		resolveId(id) {
			if (id.startsWith(ASKED))
				return { id: MARK + id, moduleSideEffects: true };
		},
		load(id) {
			if (id.startsWith(MARK + ASKED))
				return glyphModule(id.slice(MARK.length));
		},
		transform(source, id) {
			if (id.startsWith(MARK) || !SOURCE.test(id)) return;
			const code = withGlyphs(source);
			return code === undefined ? undefined : { code, map: null };
		},
	};
}
