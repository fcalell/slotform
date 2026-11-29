import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import type { Plugin } from "vite";

export { excludedImportsPlugin } from "./excluded.ts";

export function providersPlugin(): Plugin {
	const id = "virtual:slotform-providers";
	const stub = `\0${id}`;
	const path = resolve(`${GENERATED_DIR}/virtual-providers.tsx`);
	return {
		name: "slotform:providers",
		resolveId(source) {
			if (source !== id) return null;
			return existsSync(path) ? path : stub;
		},
		load(source) {
			if (source !== stub) return null;
			return "export default function Providers(props) {\n\treturn props.children;\n}\n";
		},
	};
}

export function schemaPlugin(): Plugin {
	const path = resolve(`${GENERATED_DIR}/schema.ts`);
	return {
		name: "slotform:schema",
		resolveId: (source) => (source === "virtual:slotform-schema" ? path : null),
	};
}
