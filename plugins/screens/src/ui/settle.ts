async function settled(): Promise<void> {
	const end = performance.now() + 2000;
	while (performance.now() < end) {
		const running = document
			.getAnimations()
			.filter(
				(animation) =>
					animation.playState === "running" &&
					Number.isFinite(animation.effect?.getComputedTiming().endTime ?? 0),
			);
		if (running.length === 0) return;
		await Promise.race([
			Promise.allSettled(running.map((animation) => animation.finished)),
			new Promise((resolve) => setTimeout(resolve, 100)),
		]);
	}
}

export const STABLE_FRAMES = 3;
const MAX_FRAMES = 90;
const ARRIVAL_MS = 5000;
const FETCHING = "[data-fetching]";

const arriving = () =>
	document.querySelector(FETCHING) !== null ||
	[...document.images].some(
		(image) => !image.complete && image.loading !== "lazy",
	);

export const frame = () =>
	new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const shape = () =>
	[
		document.documentElement.scrollWidth,
		document.documentElement.scrollHeight,
		document.body.getElementsByTagName("*").length,
		document.documentElement.dataset.density,
	].join("|");

export function finishPaused(): void {
	for (const animation of document.getAnimations()) {
		const end = animation.effect?.getComputedTiming().endTime ?? 0;
		if (animation.playState !== "paused" || !Number.isFinite(end)) continue;
		animation.effect?.updateTiming({ direction: "normal" });
		animation.finish();
	}
}

export async function settle(animations: boolean): Promise<void> {
	let last = "";
	let held = 0;
	const end = performance.now() + ARRIVAL_MS;
	while (arriving() && performance.now() < end) await frame();
	for (let frames = 0; frames < MAX_FRAMES && held < STABLE_FRAMES; frames++) {
		await frame();
		const now = shape();
		held = now === last ? held + 1 : 0;
		last = now;
	}
	finishPaused();
	if (animations) await settled();
}
