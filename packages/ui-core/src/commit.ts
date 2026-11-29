export interface CommitMoment<V> {
	focus(value: V): void;
	commit(value: V, onCommit: (value: V) => void): void;
	leave(value: V, onCommit: (value: V) => void): void;
	cancel(value: V, restore: (value: V) => void): void;
}

export function commitMoment<V>(): CommitMoment<V> {
	let atFocus: { value: V } | undefined;
	const commit = (value: V, onCommit: (value: V) => void) => {
		if (!atFocus || Object.is(atFocus.value, value)) return;
		atFocus = { value };
		onCommit(value);
	};
	return {
		focus(value) {
			atFocus = { value };
		},
		commit,
		leave(value, onCommit) {
			commit(value, onCommit);
			atFocus = undefined;
		},
		cancel(value, restore) {
			const at = atFocus;
			atFocus = undefined;
			if (at && !Object.is(at.value, value)) restore(at.value);
		},
	};
}
