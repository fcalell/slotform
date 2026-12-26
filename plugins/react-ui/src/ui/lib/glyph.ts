import type { IconName } from "@slotform/ui-core/descriptors";
import { createStore } from "@slotform/ui-core/store";
import type { LucideIconData } from "lucide-react";
import files from "lucide-react/dynamicIconImports";
import { useEffect, useSyncExternalStore } from "react";

type File = keyof typeof files;

const pascal = (file: string) =>
	file.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

const FILES = new Map(
	(Object.keys(files) as File[]).map((file) => [pascal(file), file]),
);

const glyphs = createStore<ReadonlyMap<IconName, LucideIconData>>(new Map());
const loading = new Map<IconName, Promise<void>>();

function load(name: IconName): Promise<void> {
	const file = FILES.get(name);
	if (!file) return Promise.reject(new Error(`no Lucide glyph ${name}`));
	let pending = loading.get(name);
	if (!pending) {
		pending = files[file]().then(
			(module) => {
				const { __iconData } = module as { __iconData: LucideIconData };
				glyphs.set(new Map(glyphs.get()).set(name, __iconData));
			},
			() => {
				loading.delete(name);
			},
		);
		loading.set(name, pending);
	}
	return pending;
}

/** Loads icons before they are shown, such as those of a message that the server does not answer. */
export const loadIcons = async (names: readonly IconName[]): Promise<void> => {
	await Promise.all(names.map(load));
};

export function useGlyph(name: IconName): LucideIconData | undefined {
	const data = useSyncExternalStore(glyphs.subscribe, () =>
		glyphs.get().get(name),
	);
	useEffect(() => {
		void load(name);
	}, [name]);
	return data;
}
