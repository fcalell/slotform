import { afterRun } from "./acts.ts";

export interface Leave {
	edit(edited: boolean): void;
	run(fn: () => unknown): unknown;
	asks(): boolean;
	subscribe(listener: () => void): () => void;
	attempt(ask: () => Promise<boolean>): Promise<boolean>;
}

export function createLeave(): Leave {
	let edited = false;
	let pending = false;
	let held = false;
	let asking = false;
	const listeners = new Set<() => void>();
	const changed = () => {
		for (const listener of listeners) listener();
	};
	const asks = () => edited && !pending;
	return {
		edit(now) {
			edited = now;
			changed();
		},
		run(fn) {
			held = edited;
			edited = false;
			pending = true;
			changed();
			return afterRun(fn, (rejected) => {
				pending = false;
				if (rejected && held) edited = true;
				held = false;
				changed();
			});
		},
		asks,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		async attempt(ask) {
			if (!asks()) return true;
			if (asking) return false;
			asking = true;
			try {
				const discard = await ask();
				if (discard) {
					edited = false;
					changed();
				}
				return discard;
			} finally {
				asking = false;
			}
		},
	};
}
