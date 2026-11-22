import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import type { Plugin } from "vite";

export { excludedImportsPlugin } from "./excluded.ts";

// The generated paths resolve against the working directory, the consumer root
// every `slotform` command runs Vite from.

// `virtual:slotform-providers` and its pass-through stub: docs/architecture/plugins/vite.md, "Preset".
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

// `virtual:slotform-schema`, which the `api` plugin always writes: docs/architecture/plugins/vite.md, "Preset".
export function schemaPlugin(): Plugin {
	const path = resolve(`${GENERATED_DIR}/schema.ts`);
	return {
		name: "slotform:schema",
		resolveId: (source) =>
			source === "virtual:slotform-schema" ? path : null,
	};
}
