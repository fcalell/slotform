import { Toast } from "@base-ui/react/toast";
import type { Offered } from "@slotform/ui-core/acts";
import type { LinkAct } from "@slotform/ui-core/descriptors";
import { TOAST_MS, type Tone } from "@slotform/ui-core/tokens";
import { createContext } from "react";
import type { Act } from "./act.ts";

export interface ToastOptions {
	/** How the act it reports ended (`done`, the default): its glyph in the tone's ink. */
	tone?: Tone;
	/** A route (`{ label, href }`, an anchor) or a retry; never an undo. Its `label` and `blocked` may be selections, or the whole act one: it paints while its read waits and stands blocked with the failed sentence once it ended. */
	act?: Offered<Act | LinkAct>;
	/** Called once the toast has left, however it went. */
	onGone?: () => void;
}

export interface ToastData extends ToastOptions {
	/** What happened (a sentence; wraps). */
	sentence: string;
}

export const toasts = Toast.createToastManager<ToastData>();

/** Queues a toast: `sentence` is what happened (a sentence; wraps). */
export function toast(sentence: string, options: ToastOptions = {}): void {
	toasts.add({
		description: sentence,
		data: { sentence, ...options },
		onRemove: options.onGone,
		timeout: TOAST_MS,
		priority: options.tone === "failed" ? "high" : "low",
	});
}

export const ToastEntry = createContext<
	Toast.Root.ToastObject<ToastData> | undefined
>(undefined);
