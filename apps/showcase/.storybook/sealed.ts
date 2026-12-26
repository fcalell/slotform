import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { sealedDocument } from "@slotform/react-ui/node/document";
import { SEALED_OPENING } from "@slotform/react-ui/node/opening";
import type { Plugin } from "vite";

const ASKED = "?sealed";

export function sealedPages(): Plugin {
	return {
		name: "showcase:sealed",
		enforce: "pre",
		async load(id) {
			if (!id.endsWith(ASKED)) return undefined;
			const file = id.slice(0, -ASKED.length);
			const folder = dirname(file);
			const { script, style, adds } = await sealedDocument({
				contents: `import ${JSON.stringify(file)};`,
				folder,
			});
			for (const added of Object.keys(adds)) {
				const path = resolve(folder, added);
				if (existsSync(path)) this.addWatchFile(path);
			}
			const page = `<!doctype html><meta charset="utf-8"><style>${style}</style><body><script>${SEALED_OPENING}</script><script type="module">${script.replaceAll("</script", "<\\/script")}</script>`;
			return `export default ${JSON.stringify(`data:text/html,${encodeURIComponent(page)}`)};`;
		},
	};
}
