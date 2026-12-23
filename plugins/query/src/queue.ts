import { type Change, readsMeet } from "@slotform/api/query-invalidation";

function mayShare(a: Change, b: Change): boolean {
	return readsMeet(a)({
		queryKey: [],
		meta: { reads: b.writes, records: b.records, scope: b.scope },
		state: { fetchStatus: "idle" },
	});
}

interface Entry {
	readonly change: Change;
	readonly start: () => void;
	readonly tell: (held: boolean) => void;
	held: boolean;
}

export interface Place {
	/** Resolves as the write's turn comes. */
	readonly turn: Promise<void>;
	/** Gives the turn, or the wait for it, to the next. */
	leave(): void;
}

/** The order a caller's writes leave in: one at a time, first come first, but for a write that may share a record with one whose outcome is not known. That one is held, with every later write that depends on it, while the others pass. */
export interface WriteQueue {
	join(change: Change, tell: (held: boolean) => void): Place;
	/** Holds what may share a record with the change until the returned call. */
	doubt(change: Change): () => void;
}

export function createWriteQueue(): WriteQueue {
	const waiting: Entry[] = [];
	const doubts = new Set<Change>();
	let running: Entry | undefined;
	let due = false;

	const hold = (entry: Entry, held: boolean) => {
		if (entry.held === held) return;
		entry.held = held;
		entry.tell(held);
	};
	const remove = (entry: Entry) => {
		const at = waiting.indexOf(entry);
		if (at >= 0) waiting.splice(at, 1);
	};
	const pass = () => {
		due = false;
		const before = [...doubts];
		for (const entry of [...waiting]) {
			const held = before.some((change) => mayShare(change, entry.change));
			if (held) before.push(entry.change);
			hold(entry, held);
			if (held || running) continue;
			running = entry;
			remove(entry);
			entry.start();
		}
	};
	const plan = () => {
		if (due) return;
		due = true;
		queueMicrotask(pass);
	};

	return {
		join(change, tell) {
			let start = () => {};
			const turn = new Promise<void>((take) => {
				start = take;
			});
			const entry: Entry = { change, start, tell, held: false };
			waiting.push(entry);
			plan();
			return {
				turn,
				leave() {
					if (running === entry) running = undefined;
					remove(entry);
					hold(entry, false);
					plan();
				},
			};
		},
		doubt(change) {
			doubts.add(change);
			return () => {
				if (doubts.delete(change)) plan();
			};
		},
	};
}
