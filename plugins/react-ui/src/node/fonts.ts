import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { basename } from "node:path";
import type { Plugin, ResolvedConfig, Rolldown } from "vite";
import { cssString, cssTokenValue, cssUrl } from "./css-escape.ts";

interface FontEntry {
	family: string;
	specifier: string;
	weight: string;
	style: "normal" | "italic";
	fallback: {
		family: string;
		ascentOverride: string;
		descentOverride: string;
		lineGapOverride: string;
		sizeAdjust: string;
	};
}

const jakartaFallback: FontEntry["fallback"] = {
	family: "Arial",
	ascentOverride: "98.88%",
	descentOverride: "21.15%",
	lineGapOverride: "0%",
	sizeAdjust: "104.98%",
};

const jakarta: FontEntry = {
	family: "Plus Jakarta Sans",
	specifier:
		"@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2",
	weight: "200 800",
	style: "normal",
	fallback: jakartaFallback,
};

const jakartaItalic: FontEntry = {
	family: "Plus Jakarta Sans",
	specifier:
		"@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-italic.woff2",
	weight: "200 800",
	style: "italic",
	fallback: jakartaFallback,
};

function plexMono(weight: "400" | "500" | "600"): FontEntry {
	return {
		family: "IBM Plex Mono",
		specifier: `@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-${weight}-normal.woff2`,
		weight,
		style: "normal",
		fallback: {
			family: "Courier New",
			ascentOverride: "102.52%",
			descentOverride: "27.5%",
			lineGapOverride: "0%",
			sizeAdjust: "99.98%",
		},
	};
}

const FONTS: readonly FontEntry[] = [
	jakarta,
	jakartaItalic,
	plexMono("400"),
	plexMono("500"),
	plexMono("600"),
];

class MissingFontError extends Error {
	constructor(font: FontEntry, cause: unknown) {
		const detail = cause instanceof Error ? cause.message : String(cause);
		super(
			`[react-ui] could not resolve font specifier ${JSON.stringify(
				font.specifier,
			)} for family ${JSON.stringify(font.family)}.\n` +
				"  - Ensure the package providing the font file is installed in your workspace.\n" +
				"  - Check the specifier path is correct (typos, wrong `files/` subpath, missing weight).\n" +
				`  - Underlying resolver error: ${detail}`,
		);
		this.name = "MissingFontError";
	}
}

function resolveFontAbs(font: FontEntry): string {
	try {
		const require = createRequire(import.meta.url);
		return require.resolve(font.specifier);
	} catch (err) {
		throw new MissingFontError(font, err);
	}
}

function joinBase(base: string, path: string): string {
	const b = base.endsWith("/") ? base : `${base}/`;
	const p = path.startsWith("/") ? path.slice(1) : path;
	return `${b}${p}`;
}

function findBundleUrl(
	bundle: Rolldown.OutputBundle,
	base: string,
	fontAbs: string,
): string | null {
	const target = basename(fontAbs);
	for (const entry of Object.values(bundle)) {
		if (entry.type !== "asset") continue;
		if (entry.originalFileNames.some((n) => n.endsWith(target))) {
			return joinBase(base, entry.fileName);
		}
		if (entry.fileName.endsWith(`/${target}`) || entry.fileName === target) {
			return joinBase(base, entry.fileName);
		}
	}
	return null;
}

const compatible: Record<string, string[]> = {
	Arial: ["Arial", "Liberation Sans", "Arimo", "Helvetica"],
	"Courier New": ["Courier New", "Liberation Mono", "Cousine"],
};

function localSources(family: string): string {
	return (compatible[family] ?? [family])
		.map((name) => `local(${cssString(name)})`)
		.join(", ");
}

export function fallbackFaces(): string {
	const byFamily = new Map(FONTS.map((font) => [font.family, font.fallback]));
	return [...byFamily]
		.map(
			([family, fallback]) => `@font-face {
	font-family: ${cssString(`${family} Fallback`)};
	src: ${localSources(fallback.family)};
	ascent-override: ${cssTokenValue(fallback.ascentOverride)};
	descent-override: ${cssTokenValue(fallback.descentOverride)};
	line-gap-override: ${cssTokenValue(fallback.lineGapOverride)};
	size-adjust: ${cssTokenValue(fallback.sizeAdjust)};
}`,
		)
		.join("\n");
}

const faceFrom = (font: FontEntry, href: string): string => `@font-face {
	font-family: ${cssString(font.family)};
	src: ${cssUrl(href)} format("woff2");
	font-weight: ${cssTokenValue(font.weight)};
	font-style: ${font.style};
	font-display: swap;
}`;

export function heldFaces({
	mono,
	italic,
}: {
	mono: boolean;
	italic: boolean;
}): Array<{ file: string; rule: string }> {
	return FONTS.filter(
		({ family, style }) =>
			(mono || family === jakarta.family) && (italic || style === "normal"),
	).map((font) => {
		const file = resolveFontAbs(font);
		return {
			file,
			rule: faceFrom(
				font,
				`data:font/woff2;base64,${readFileSync(file, "base64")}`,
			),
		};
	});
}

export function themeFontsPlugin(): Plugin {
	let config: ResolvedConfig;

	return {
		name: "slotform:theme-fonts",

		configResolved(c) {
			config = c;
		},

		buildStart() {
			if (config.command !== "build") return;
			for (const font of FONTS) {
				const abs = resolveFontAbs(font);
				this.emitFile({
					type: "asset",
					name: basename(abs),
					originalFileName: abs,
					source: readFileSync(abs),
				});
			}
		},

		transformIndexHtml: {
			order: "post",
			handler(_html, ctx) {
				const tags: Array<{
					tag: string;
					injectTo: "head" | "head-prepend";
					attrs?: Record<string, string | boolean>;
					children?: string;
				}> = [];

				const resolved: Array<{ font: FontEntry; href: string }> = [];

				for (const font of FONTS) {
					const abs = resolveFontAbs(font);
					let href: string;
					if (config.command === "build" && ctx.bundle) {
						const fromBundle = findBundleUrl(ctx.bundle, config.base, abs);
						if (!fromBundle) {
							throw new Error(
								`[react-ui] internal error: resolved ${JSON.stringify(
									font.specifier,
								)} for family ${JSON.stringify(font.family)}, ` +
									"but it was not found in the emitted bundle even though " +
									"buildStart emits it as an asset. This should not happen — " +
									"please report a bug.",
							);
						}
						href = fromBundle;
					} else {
						href = `/@fs/${abs}`;
					}
					resolved.push({ font, href });

					tags.push({
						tag: "link",
						injectTo: "head",
						attrs: {
							rel: "preload",
							as: "font",
							type: "font/woff2",
							href,
							crossorigin: "",
						},
					});
				}

				if (resolved.length > 0) {
					tags.push({
						tag: "style",
						injectTo: "head",
						children: [
							...resolved.map(({ font, href }) => faceFrom(font, href)),
							fallbackFaces(),
						].join("\n"),
					});
				}

				return tags;
			},
		},
	};
}
