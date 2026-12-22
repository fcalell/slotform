import { isPlain } from "./plain.ts";

type Walked = Readonly<Record<string, unknown>>;

function walked(value: unknown): value is Walked {
	if (Array.isArray(value)) {
		return value.length === Object.keys(value).length;
	}
	return (
		isPlain(value) &&
		Object.prototype.toString.call(value) === "[object Object]"
	);
}

/** Whether two values are one by what they hold: plain objects and lists compare by their entries, anything else by identity. */
export function sameDeep(was: unknown, now: unknown, depth = 0): boolean {
	if (was === now) return true;
	if (depth > 500 || !walked(was) || !walked(now)) return false;
	if (Array.isArray(was) !== Array.isArray(now)) return false;
	const keys = Object.keys(now);
	if (Object.keys(was).length !== keys.length) return false;
	return keys.every((key) =>
		was[key] === now[key]
			? Object.hasOwn(was, key)
			: sameDeep(was[key], now[key], depth + 1),
	);
}

/** `memo`'s comparison for a collection's row: its props are equal when each is the same one, and its `by` prop (the row's item) is deeply equal to the last; a prop in `ignored` is read once, when the row mounts, and never renders it again. */
export function sameBy<K extends string>(by: K, ...ignored: string[]) {
	return <P extends Record<K, unknown>>(was: P, now: P): boolean => {
		const both: readonly Walked[] = [was, now];
		for (const key of new Set([...Object.keys(was), ...Object.keys(now)])) {
			if (ignored.includes(key)) continue;
			const [a, b] = both.map((props) => props[key]);
			if (key === by ? !sameDeep(a, b) : !Object.is(a, b)) return false;
		}
		return true;
	};
}
