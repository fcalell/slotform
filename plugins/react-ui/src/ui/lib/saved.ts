import { createStore } from "@slotform/ui-core/store";
import { createLocalStorage } from "@ui-sdk/core";
import { useCallback, useMemo, useSyncExternalStore } from "react";
import * as z from "zod/mini";

function createChoice(key: string) {
	const storage = createLocalStorage(key);
	const unsaved = createStore<string | undefined>(undefined, {
		source: (store) => storage.subscribe(() => store.set(undefined)),
	});
	return {
		subscribe: unsaved.subscribe,
		get: () => unsaved.get() ?? storage.get(),
		set(value: string) {
			if (!storage.set(value)) unsaved.set(value);
			else if (unsaved.get() !== undefined) unsaved.set(undefined);
		},
	};
}

const choices = new Map<string, ReturnType<typeof createChoice>>();

export function savedChoice(key: string) {
	const known = choices.get(key);
	if (known) return known;
	const choice = createChoice(key);
	choices.set(key, choice);
	return choice;
}

export function readSaved<T>(
	raw: string | null,
	schema: z.ZodMiniType<T>,
): T | undefined {
	if (raw === null) return undefined;
	try {
		return schema.safeParse(JSON.parse(raw)).data;
	} catch {
		return undefined;
	}
}

export type SavedChoices = Readonly<Record<string, boolean>>;

const flag = z.boolean();

export function useChoices(key: string, names: readonly string[]) {
	const items = useMemo(
		() => names.map((name) => savedChoice(JSON.stringify([key, name]))),
		[key, names],
	);
	const subscribe = useCallback(
		(listener: () => void) => {
			const stops = items.map((item) => item.subscribe(listener));
			return () => {
				for (const stop of stops) stop();
			};
		},
		[items],
	);
	const raw = useSyncExternalStore(
		subscribe,
		() => JSON.stringify(items.map((item) => item.get())),
		() => null,
	);
	const chosen = useMemo(() => {
		const values = readSaved(raw, z.array(z.nullable(z.string())));
		const picked: Record<string, boolean> = Object.create(null);
		names.forEach((name, index) => {
			const value = readSaved(values?.[index] ?? null, flag);
			if (value !== undefined) picked[name] = value;
		});
		return picked;
	}, [raw, names]);
	const choose = useCallback(
		(name: string, on: boolean) =>
			savedChoice(JSON.stringify([key, name])).set(JSON.stringify(on)),
		[key],
	);
	return { chosen, choose };
}
