import type { IconName } from "@slotform/ui-core/descriptors";
import type { LucideIconData } from "lucide-react";

export async function fetchGlyph(name: IconName): Promise<LucideIconData> {
	const { FILES } = await import("../glyph-files.ts");
	const load = FILES.get(name);
	if (!load) throw new Error(`no Lucide glyph ${name}`);
	return (await load()).__iconData;
}
