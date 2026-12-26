import type { IconName } from "@slotform/ui-core/descriptors";
import type { LucideIconData } from "lucide-react";
import { tell } from "../sealed-line.ts";

const waiting = new Map<IconName, (data: LucideIconData) => void>();

export function fetchGlyph(name: IconName): Promise<LucideIconData> {
	return new Promise((resolve) => {
		waiting.set(name, resolve);
		tell({ glyph: name });
	});
}

export function glyphCame(name: IconName, data: LucideIconData): void {
	waiting.get(name)?.(data);
	waiting.delete(name);
}
