import { membership } from "@slotform/api/lib/membership";
import type { SCREEN_STATES } from "../node/screens.ts";

/** A screen's state in the workbench: `data` always, and the states of its calls when a plugin answers them. */
export type ScreenState = (typeof SCREEN_STATES)[number]["state"];

export const isPlain = (value: unknown): value is Record<string, unknown> => {
	if (typeof value !== "object" || value === null) return false;
	const prototype = Object.getPrototypeOf(value);
	return prototype === Object.prototype || prototype === null;
};

function emptied(value: unknown, none: string): unknown {
	if (Array.isArray(value)) return [];
	if (!isPlain(value)) return value;
	if (Array.isArray(value.data) && "nextCursor" in value)
		return { ...value, data: [], nextCursor: null };
	if (Array.isArray(value.data) && "total" in value && "offset" in value)
		return { ...value, data: [], total: 0, membership: none };
	const schema = value.type === "object" && isPlain(value.properties);
	return Object.fromEntries(
		Object.entries(value).map(([key, item]) => [
			key,
			schema && key === "properties" ? {} : emptied(item, none),
		]),
	);
}

/** The empty state of an answer: lists emptied, a page's rows, total and membership gone, every other value kept. */
export async function emptyOf(value: unknown): Promise<unknown> {
	return emptied(value, await membership([]));
}

/** What a call of a loading story waits on: it never answers. */
export const loadingHold = new Promise<never>(() => {});

let held = 0;

const unanswered = new Set<string>();

/** Holds one read of a loading story, so the checks wait for every other read but this one. */
export function holdRead(): Promise<never> {
	held += 1;
	return loadingHold;
}

export function heldReads(): number {
	return held;
}

export function startStory(): void {
	held = 0;
	unanswered.clear();
}

/** Fails the story with this message, once. */
export function recordUnanswered(message: string): void {
	unanswered.add(message);
}

/** Fails the story with this message, once, and logs it where the call was left. */
export function noteUnanswered(message: string): void {
	if (unanswered.has(message)) return;
	unanswered.add(message);
	console.error(message);
}

export function unansweredCalls(): readonly string[] {
	return [...unanswered];
}
