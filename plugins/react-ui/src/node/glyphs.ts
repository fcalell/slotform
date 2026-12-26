import { fileURLToPath } from "node:url";
import type { LucideIconData } from "lucide-react";
import { dynamicIconImports as files } from "lucide-react/dynamic.mjs";
import type { Plugin } from "vite";
import { FILES } from "../ui/lib/glyph-files.ts";

const GLYPH = "\0slotform:glyph/";
const ASKED = "slotform:glyph/";
const STORE = fileURLToPath(
	new URL("../../src/ui/lib/glyph.ts", import.meta.url),
);
const SOURCE = /\.tsx?(\?|$)/;
const NAMED = /"([A-Z][A-Za-z0-9]*)"/g;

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
				return { id: `\0${id}`, moduleSideEffects: true };
		},
		async load(id) {
			if (!id.startsWith(GLYPH)) return;
			const name = id.slice(GLYPH.length);
			const file = FILES.get(name);
			if (!file) return;
			const { __iconData } = (await files[file]()) as unknown as {
				__iconData: LucideIconData;
			};
			return `import { addGlyph } from ${JSON.stringify(STORE)};\naddGlyph(${JSON.stringify(name)}, ${JSON.stringify(__iconData)});\n`;
		},
		transform(code, id) {
			if (id.startsWith("\0") || !SOURCE.test(id)) return;
			const names = new Set(
				[...code.matchAll(NAMED)].flatMap(([, name]) =>
					name !== undefined && FILES.has(name) ? [name] : [],
				),
			);
			if (names.size === 0) return;
			const carried = [...names].map(
				(name) => `import ${JSON.stringify(ASKED + name)};`,
			);
			return { code: `${code}\n${carried.join("\n")}\n`, map: null };
		},
	};
}
