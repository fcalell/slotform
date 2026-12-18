import { useSyncExternalStore } from "react";
import type { Act, Confirmation, Decision } from "../descriptors.ts";
import { createIdQueue, type QueueEntry } from "../queue.ts";
import type { Words } from "../tokens.ts";

export type ConfirmEntry = QueueEntry<Confirmation>;

const queue = createIdQueue<Confirmation>();

/** Queues a decision; returns its id. */
export function confirm(confirmation: Confirmation): number {
	return queue.add(confirmation);
}

const answers = new Map<number, () => void>();

/** A decision to ask: its act is the answer, so it carries its words alone. */
export interface Question extends Decision {
	act: Pick<Act, "label" | "destructive">;
}

export function ask(question: Question): Promise<boolean> {
	if (queue.entries.size === 0) return Promise.resolve(false);
	return new Promise((resolve) => {
		let taken = false;
		const id = confirm({
			...question,
			act: {
				...question.act,
				onAct: () => {
					taken = true;
				},
			},
		});
		answers.set(id, () => resolve(taken));
	});
}

export function askDiscard(words: Words): Promise<boolean> {
	return ask({
		title: words.discardEdit,
		sentence: words.editUnsaved,
		act: {
			label: words.discard,
			destructive: true,
		},
		cancel: words.keepEditing,
	});
}

export function dismissConfirmation(id: number): void {
	if (!queue.remove(id)) return;
	answers.get(id)?.();
	answers.delete(id);
}

export function useConfirmations(): ConfirmEntry[] {
	return useSyncExternalStore(queue.entries.subscribe, queue.entries.get);
}
