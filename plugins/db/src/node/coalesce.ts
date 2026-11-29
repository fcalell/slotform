export function coalesce(op: () => Promise<void>): () => Promise<void> {
	let current: Promise<void> | null = null;
	let queued: Promise<void> | null = null;
	const start = (): Promise<void> => {
		queued = null;
		current = op().finally(() => {
			current = null;
		});
		return current;
	};
	return () => {
		if (queued) return queued;
		if (!current) return start();
		queued = current.then(start, start);
		return queued;
	};
}
