import { createStore } from "@slotform/ui-core/store";
import type { ToastData } from "./toast.ts";

export interface Entry {
	readonly key: number;
	readonly data: ToastData;
	readonly leaving: boolean;
}

export const notices = createStore<readonly Entry[]>([]);
const mounted = new WeakSet<ToastData>();
let next = 0;

export function post(data: ToastData): void {
	const all = notices.get();
	const entry = { key: ++next, data, leaving: false };
	const index = all.findIndex(
		(one) => data.id !== undefined && one.data.id === data.id,
	);
	notices.set(index < 0 ? [...all, entry] : all.with(index, entry));
}

export function remove(entry: Entry): void {
	const all = notices.get();
	if (!all.includes(entry)) return;
	notices.set(all.filter((one) => one !== entry));
	entry.data.onGone?.();
}

export function close(entry: Entry): void {
	const all = notices.get();
	const index = all.indexOf(entry);
	if (index < 0 || entry.leaving) return;
	if (mounted.has(entry.data))
		notices.set(all.with(index, { ...entry, leaving: true }));
	else remove(entry);
}

export function present(data: ToastData) {
	mounted.add(data);
	return () => {
		mounted.delete(data);
		const leaving = notices
			.get()
			.find((one) => one.data === data && one.leaving);
		if (leaving) remove(leaving);
	};
}
