import type { Face } from "./sealed-line.ts";

const FILE = /url\("?([^")]+)"?\)/;

function* listed(): Generator<CSSFontFaceRule> {
	for (const sheet of document.styleSheets) {
		if (sheet.href) continue;
		for (const rule of sheet.cssRules)
			if (rule instanceof CSSFontFaceRule) yield rule;
	}
}

let faces: Promise<readonly Face[]> | undefined;

export function pageFaces(): Promise<readonly Face[]> {
	faces ??= Promise.all(
		[...listed()].flatMap(({ style }) => {
			const file = FILE.exec(style.getPropertyValue("src"))?.[1];
			if (!file) return [];
			return fetch(file)
				.then((answer) => (answer.ok ? answer.arrayBuffer() : undefined))
				.catch(() => undefined)
				.then((source) =>
					source
						? [
								{
									family: style
										.getPropertyValue("font-family")
										.replaceAll('"', ""),
									source,
									weight: style.getPropertyValue("font-weight"),
									style: style.getPropertyValue("font-style"),
								},
							]
						: [],
				);
		}),
	).then((all) => all.flat());
	return faces;
}
