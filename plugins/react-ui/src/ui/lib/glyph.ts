import type { IconName } from "@slotform/ui-core/descriptors";
import { createStore } from "@slotform/ui-core/store";
import type { LucideIconData } from "lucide-react";
import { dynamicIconImports as files } from "lucide-react/dynamic.mjs";
import { useEffect, useSyncExternalStore } from "react";
import { FILES } from "./glyph-files.ts";

const glyphs = createStore<ReadonlyMap<string, LucideIconData>>(new Map());
const loading = new Map<IconName, Promise<void>>();

export const addGlyph = (name: string, data: LucideIconData): void => {
	if (!glyphs.get().has(name))
		glyphs.set(new Map(glyphs.get()).set(name, data));
};

function load(name: IconName): Promise<void> {
	const file = FILES.get(name);
	if (!file) return Promise.reject(new Error(`no Lucide glyph ${name}`));
	let pending = loading.get(name);
	if (!pending) {
		pending = files[file]().then(
			(module) =>
				addGlyph(name, (module as { __iconData: LucideIconData }).__iconData),
			() => {
				loading.delete(name);
			},
		);
		loading.set(name, pending);
	}
	return pending;
}

export function useGlyph(name: IconName): LucideIconData | undefined {
	const data = useSyncExternalStore(glyphs.subscribe, () =>
		glyphs.get().get(name),
	);
	useEffect(() => {
		if (!data) void load(name);
	}, [name, data]);
	return data;
}
