import type { RequestHandler, WebSocketHandler } from "msw";
import type { ComponentType } from "react";
import type { ScreenState } from "./answers.ts";

/** One story as a preview part answers it: its state, its route's params, the app's procedure fixtures and the fixture trees plugins contribute. */
export interface PreviewStory {
	state: ScreenState;
	params: Readonly<Record<string, string>>;
	procedures: unknown;
	plugins: readonly unknown[];
}

/** What a plugin adds to every screen story: the paths on the preview's origin it must answer, the handlers that answer one story, a component mounted inside the app's providers and the reads still in flight. */
export interface PreviewPart {
	answers?: readonly string[];
	handlers?(story: PreviewStory): (RequestHandler | WebSocketHandler)[];
	Observer?: ComponentType;
	pending?(): number;
}

/** The default export of a module a plugin names in the screens `previewParts` slot: it receives the options the plugin gave there. */
export type PreviewPartFactory<TOptions = unknown> = (
	options: TOptions,
) => PreviewPart;
