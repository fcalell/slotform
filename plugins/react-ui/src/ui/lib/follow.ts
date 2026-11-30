import { eased, mix } from "@slotform/ui-core/follow";
import { NOOP } from "./noop.ts";

function base(): number {
	return Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(
			"--transition-duration-base",
		),
	);
}

/** A move the script carries because CSS cannot: `from` to `to` on `base` `in-out`, each frame handed to `apply` (the canvas viewport, whose grid and layer both follow). */
export function travel<T extends Record<string, number>>(
	from: T,
	to: T,
	apply: (view: T) => void,
): () => void {
	const duration = base();
	if (!(duration > 0)) {
		apply(to);
		return NOOP;
	}
	let start: number | undefined;
	let frame = 0;
	const step = (now: number) => {
		start ??= now;
		const share = Math.min(1, (now - start) / duration);
		if (share >= 1) {
			apply(to);
			return;
		}
		const along = eased("in-out", share);
		apply(
			Object.fromEntries(
				Object.keys(from).map((key) => [
					key,
					mix(from[key] ?? 0, to[key] ?? 0, along),
				]),
			) as T,
		);
		frame = requestAnimationFrame(step);
	};
	frame = requestAnimationFrame(step);
	return () => cancelAnimationFrame(frame);
}
