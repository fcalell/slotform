import type { IconName } from "@slotform/ui-core/descriptors";
import { createStore } from "@slotform/ui-core/store";
import type { LucideIconData } from "lucide-react";
import { useCallback, useSyncExternalStore } from "react";
import { fetchGlyph } from "#glyphs";

const glyphs = createStore<ReadonlyMap<string, LucideIconData>>(new Map());
const loading = new Map<IconName, Promise<LucideIconData | undefined>>();

export const addGlyph = (name: string, data: LucideIconData): void => {
	if (!glyphs.get().has(name))
		glyphs.set(new Map(glyphs.get()).set(name, data));
};

export async function loadGlyph(
	name: IconName,
): Promise<LucideIconData | undefined> {
	const had = glyphs.get().get(name) ?? loading.get(name);
	if (had) return had;
	const pending = fetchGlyph(name).then(
		(data) => {
			addGlyph(name, data);
			return data;
		},
		() => {
			loading.delete(name);
			return undefined;
		},
	);
	loading.set(name, pending);
	return pending;
}

export function useGlyph(name: IconName): LucideIconData | undefined {
	const subscribe = useCallback(
		(listener: () => void) => {
			if (!glyphs.get().has(name)) void loadGlyph(name);
			return glyphs.subscribe(listener);
		},
		[name],
	);
	const read = () => glyphs.get().get(name);
	return useSyncExternalStore(subscribe, read, read);
}
