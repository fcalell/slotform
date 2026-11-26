import { page } from "vitest/browser";
import { HEIGHT, SHOT_MAX_HEIGHT } from "../widths.ts";
import { hiddenHeight, settled } from "./page.ts";

// A drawn page settling after a mount or a resize, shared by the screens run's
// checks and any run that shoots stories: docs/architecture/plugins/screens.md, "Test run order".

// A resize settles over frames: layout that reads the viewport in script
// (a media query hook, a resize observer, a container query's restyle, a
// tree swapped for the width) follows it a frame or several later. The page is
// settled once its size and element count hold for a few frames running; the
// first time, the animations the mount started have ended too.
export const STABLE_FRAMES = 3;
const MAX_FRAMES = 90;

export const frame = () =>
	new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const shape = () =>
	[
		document.documentElement.scrollWidth,
		document.documentElement.scrollHeight,
		document.body.getElementsByTagName("*").length,
		document.documentElement.dataset.density,
	].join("|");

// Storybook's test run pauses every animation once the story's play ends
// (`pauseAnimations`, which holds the ones running at their end), so an
// animation a part starts after that (a Canvas fading in once its layout has
// run) stays paused at its first frame, and a shot of it draws the part
// hidden. A finite paused animation is played forward to its end.
export function finishPaused(): void {
	for (const animation of document.getAnimations()) {
		const end = animation.effect?.getComputedTiming().endTime ?? 0;
		// An endless one (a spinner, a shimmer) has no end to go to.
		if (animation.playState !== "paused" || !Number.isFinite(end)) continue;
		// The pause also reverses every animation, which would end it at its
		// first frame.
		animation.effect?.updateTiming({ direction: "normal" });
		animation.finish();
	}
}

export async function settle(animations: boolean): Promise<void> {
	let last = "";
	let held = 0;
	for (let frames = 0; frames < MAX_FRAMES && held < STABLE_FRAMES; frames++) {
		await frame();
		const now = shape();
		held = now === last ? held + 1 : 0;
		last = now;
	}
	finishPaused();
	if (animations) await settled();
}

// Grows the viewport at `width` until no scroller hides anything, up to the
// shot's cap, for a shot of the whole page (a taller viewport can reflow what
// it holds, so it is measured again). `resized` runs after each growth, before
// the page settles. The next resize puts the height back.
export async function grow(
	width: number,
	resized: () => void = () => {},
): Promise<void> {
	let height = HEIGHT;
	let hidden = hiddenHeight();
	while (hidden > 0 && height < SHOT_MAX_HEIGHT) {
		height = Math.min(height + hidden, SHOT_MAX_HEIGHT);
		await page.viewport(width, height);
		resized();
		await settle(false);
		hidden = hiddenHeight();
	}
}
