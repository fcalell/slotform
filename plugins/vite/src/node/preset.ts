import { resolve } from "node:path";
import { GENERATED_DIR } from "@slotform/cli";
import type { Plugin } from "vite";

export { excludedImportsPlugin } from "./excluded.ts";

export function providersPlugin(): Plugin {
	const path = resolve(`${GENERATED_DIR}/virtual-providers.tsx`);
	return {
		name: "slotform:providers",
		resolveId: (source) =>
			source === "virtual:slotform-providers" ? path : null,
	};
}

export function schemaPlugin(): Plugin {
	const path = resolve(`${GENERATED_DIR}/schema.ts`);
	return {
		name: "slotform:schema",
		resolveId: (source) => (source === "virtual:slotform-schema" ? path : null),
	};
}
