import { scriptHash } from "@slotform/vite/csp";
import type { Plugin } from "vite";
import type { ThemeMode } from "../types.ts";

export function modeScript(mode: ThemeMode): string {
	const fallback = mode
		? JSON.stringify(mode)
		: "matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'";
	const follow = mode
		? ""
		: "try{var q=matchMedia('(prefers-color-scheme: dark)');q.addEventListener('change',function(e){var s;try{s=localStorage.getItem('theme')}catch(x){}if(s!=='light'&&s!=='dark')document.documentElement.classList.toggle('dark',e.matches);});}catch(e){}";
	return `(function(){try{var t;try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark')t=${fallback};if(t==='dark')document.documentElement.classList.add('dark');}catch(e){}try{var a=parseFloat(localStorage.getItem('accent'));if(isFinite(a))document.documentElement.style.setProperty('--accent',a);}catch(e){}${follow}})();`;
}

export function modeScriptPolicy(mode: ThemeMode): string {
	return `script-src 'self' ${scriptHash(modeScript(mode))}`;
}

export function themeModePlugin(mode?: ThemeMode): Plugin {
	return {
		name: "slotform:theme-mode",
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
