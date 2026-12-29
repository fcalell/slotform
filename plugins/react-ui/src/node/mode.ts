import { readFileSync } from "node:fs";
import { scriptHash } from "@slotform/vite/csp";
import type { Plugin } from "vite";
import type { ThemeMode } from "../types.ts";
import { ACCENT, colorScheme, hue, TURN } from "../ui/lib/theme.ts";

export function modeScript(mode: ThemeMode): string {
	const scheme = colorScheme(mode);
	return `(() => {
	const root = document.documentElement;
	root.dataset.defaultMode = ${JSON.stringify(scheme.defaultValue)};
	let mode;
	try { mode = localStorage.getItem(${JSON.stringify(scheme.storage?.id)}); } catch {}
	if (!${JSON.stringify(scheme.values)}.includes(mode)) mode = root.dataset.defaultMode;
	root.classList.toggle("dark", mode === "dark" || (mode === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches));
	try {
		const accent = JSON.parse(localStorage.getItem("${ACCENT}"));
		if (typeof accent === "number" && accent >= 0 && accent < ${TURN}) root.style.setProperty("--accent", String(accent));
	} catch {}
})();`;
}

export function modeScriptPolicy(mode: ThemeMode): string {
	return `script-src 'self' ${scriptHash(modeScript(mode))}`;
}

export function themeModePlugin(mode?: ThemeMode, accent?: number): Plugin {
	const tokens = readFileSync(
		new URL("../../src/ui/look.css", import.meta.url),
		"utf8",
	);
	const defaultAccent =
		accent ?? hue.parse(Number(/--accent:\s*([^;]+);/.exec(tokens)?.[1]));
	return {
		name: "slotform:theme-mode",
		config: () => ({
			define: {
				__SLOTFORM_DEFAULT_MODE__: JSON.stringify(
					colorScheme(mode).defaultValue,
				),
				__SLOTFORM_DEFAULT_ACCENT__: JSON.stringify(defaultAccent),
			},
		}),
		transformIndexHtml: {
			order: "post",
			handler: () => [
				{
					tag: "script",
					injectTo: "head-prepend",
					children: modeScript(mode),
				},
			],
		},
	};
}
