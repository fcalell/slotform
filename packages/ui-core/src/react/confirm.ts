import { useEffect, useSyncExternalStore } from "react";
import type { Act, Confirmation, Decision } from "../descriptors.ts";
import { createIdQueue, type QueueEntry } from "../queue.ts";
import type { Words } from "../tokens.ts";

export type ConfirmEntry = QueueEntry<Confirmation>;

const queue = createIdQueue<Confirmation>();

let presenters = 0;

/** Queues a decision; returns its id. */
export function confirm(confirmation: Confirmation): number {
	return queue.add(confirmation);
}

const answers = new Map<number, () => void>();

/** A decision to ask: its act is the answer, so it carries its words alone. */
export interface Question extends Decision {
	act: Pick<Act, "label" | "destructive">;
}

/** How a question ended: the act was taken, the viewer declined, the asker withdrew it, or nothing on the page can show it. */
export type Answer = "taken" | "declined" | "withdrawn" | "unshown";

/** An asked question: its answer, and `withdraw`, which its owner calls when it left or its terms changed, answering `withdrawn`. */
export interface Asked {
	answer: Promise<Answer>;
	withdraw: () => void;
}

const UNSHOWN: Asked = {
	answer: Promise.resolve("unshown"),
	withdraw: () => {},
};

export function ask(question: Question): Asked {
	if (presenters === 0) return UNSHOWN;
	let ended: Answer = "declined";
	let id = 0;
	const answer = new Promise<Answer>((resolve) => {
		id = confirm({
			...question,
			act: {
				...question.act,
				onAct: () => {
					ended = "taken";
				},
			},
		});
		answers.set(id, () => resolve(ended));
	});
	return {
		answer,
		withdraw: () => {
			ended = "withdrawn";
			dismissConfirmation(id);
		},
	};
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
	}).answer.then((answer) => answer === "taken");
}

export function dismissConfirmation(id: number): void {
	if (!queue.remove(id)) return;
	answers.get(id)?.();
	answers.delete(id);
}

/** Withdraws every open decision, each answering `declined`: the caller it was offered to changed, so no reviewed act is taken under another. */
export function withdrawConfirmations(): void {
	for (const entry of queue.entries.get()) dismissConfirmation(entry.id);
}

/** The queued decisions, for the one component that presents them: while it is mounted, `ask` can be answered, and the last to leave withdraws what still stands. */
export function useConfirmations(): ConfirmEntry[] {
	useEffect(() => {
		presenters += 1;
		return () => {
			presenters -= 1;
			if (presenters === 0) withdrawConfirmations();
		};
	}, []);
	return useSyncExternalStore(queue.entries.subscribe, queue.entries.get);
}
