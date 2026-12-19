import type { ScreenState } from "./answers.ts";
import type { RouteId } from "./fixtures.ts";
import type { StoryHost } from "./host.ts";

/** What a screen's play is handed: the story's canvas and the runner's host (the accessibility tree, real key presses, the viewport's size and the user preferences). */
export interface ScreenPlayContext {
	canvasElement: HTMLElement;
	host: StoryHost;
}

/** A play on one screen in one state: it drives the app's own router as a person would (types, opens a row, resizes, goes Back) and asserts what follows; it runs before the screen's checks and shots. */
export type ScreenPlay = (context: ScreenPlayContext) => Promise<void>;

/** The app's screen plays by route id, then by screen state. */
export type ScreenPlays = {
	[Id in RouteId]?: { [State in ScreenState]?: ScreenPlay };
};

/** The app's screen plays, the default export of `src/app/plays.ts`: `slotform screens test` runs each on its screen's story in the app's own router, on the fixtures, before that story's checks. */
export function definePlays(plays: ScreenPlays): ScreenPlays {
	return plays;
}
