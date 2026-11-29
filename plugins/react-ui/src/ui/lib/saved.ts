import { createStore } from "@slotform/ui-core/store";

const held = createStore(new Map<string, string | null>());

export const subscribeSaved = held.subscribe;

export function savedChoice(key: string): string | null {
	const saved = held.get();
	if (!saved.has(key)) {
		try {
			saved.set(key, localStorage.getItem(key));
		} catch {
			saved.set(key, null);
		}
	}
	return saved.get(key) ?? null;
}

export function saveChoice(key: string, value: string): void {
	held.get().set(key, value);
	try {
		localStorage.setItem(key, value);
	} catch {}
	held.emit();
}
