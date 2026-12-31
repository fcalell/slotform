import type { D1Settings } from "../../types.ts";

export function d1Runtime(settings: D1Settings) {
	return {
		source: "@slotform/db/runtime",
		options: { binding: { kind: "string" as const, value: settings.binding } },
	};
}
