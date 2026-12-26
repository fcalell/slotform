import { Toast } from "@base-ui/react/toast";
import type { Offered } from "@slotform/ui-core/acts";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { TOAST_MS, type Tone } from "@slotform/ui-core/tokens";
import { createContext } from "react";
import type { Act } from "./act.ts";

export interface ToastOptions {
	/** How the act it reports ended (`done`, the default): its glyph in the tone's ink. */
	tone?: Tone;
	/** A route (`{ label, href }`, an anchor), a retry or an undo. Its `label` and `blocked` may be selections, or the whole act one: it paints while its read waits and stands blocked with the failed sentence once it ended. */
	act?: Offered<Act | LinkAct>;
	/** Called once the toast has left, however it went. */
	onGone?: () => void;
	/** A toast standing under the same id is replaced in place, so one act's repeated failure keeps one toast and one Retry. */
	id?: string;
	/** The act the toast reports on, named before the sentence, so toasts of several acts read apart. */
	subject?: string;
	/** It stays until it is swiped away or dismissed, for a thing that waits on the viewer. */
	stays?: boolean;
}

export interface ToastData extends ToastOptions {
	/** What happened (a sentence; wraps). */
	sentence: string;
}

export const toasts = Toast.createToastManager<ToastData>();

/** Queues a toast: `sentence` is what happened (a sentence; wraps). */
export function toast(sentence: string, options: ToastOptions = {}): void {
	toasts.add({
		id: options.id,
		description: sentence,
		data: { sentence, ...options },
		onRemove: options.onGone,
		priority: options.tone === "failed" ? "high" : "low",
		timeout: options.stays || options.tone === "failed" ? 0 : TOAST_MS,
	});
}

/** Takes down the toast standing under this id, if one stands. */
export function dismiss(id: string): void {
	toasts.close(id);
}

export const ToastEntry = createContext<
	Toast.Root.ToastObject<ToastData> | undefined
>(undefined);
