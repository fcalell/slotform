import type { IconName } from "@slotform/ui-core/descriptors";
import type { LucideIconData } from "lucide-react";
import { dynamicIconImports as files } from "lucide-react/dynamic.mjs";
import { FILES } from "../glyph-files.ts";

export async function fetchGlyph(name: IconName): Promise<LucideIconData> {
	const file = FILES.get(name);
	if (!file) throw new Error(`no Lucide glyph ${name}`);
	const { __iconData } = (await files[file]()) as unknown as {
		__iconData: LucideIconData;
	};
	return __iconData;
}
