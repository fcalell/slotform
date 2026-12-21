import { isMissing } from "@slotform/api/client";
import { drew } from "@slotform/ui-core/acts";
import { type Query, queryOf, type ReadAnswer } from "@slotform/ui-core/read";
import {
	hashKey,
	type Mutation as Kept,
	type MutationCache,
	type MutationState,
} from "@tanstack/react-query";

/** A send read's options: its key is the key every send it follows carries, `once` that the hook sends it itself, and `resend` sends the latest input again. */
export interface SendOptions {
	readonly queryKey: readonly unknown[];
	readonly once: boolean;
	readonly resend: () => Promise<unknown>;
}

/** The read of the sends made under `queryKey`, the latest one's state as its answer. */
export function sendRead<O>(options: SendOptions): Query<O> {
	return queryOf<O>(options, hashKey(options.queryKey), {
		kind: "send",
		missing: isMissing,
	});
}

const optionsOf = (read: Query<unknown>) => read.options as SendOptions;

/** The send the cache holds last under the read's key. */
export function latestSend(
	cache: MutationCache,
	read: Query<unknown>,
): Kept | undefined {
	return cache
		.findAll({ mutationKey: optionsOf(read).queryKey, exact: true })
		.at(-1);
}

/** Sends the read's latest input again. */
export function resend(read: Query<unknown>): Promise<unknown> {
	return optionsOf(read).resend();
}

const ANSWER: Omit<ReadAnswer, "status" | "fetchStatus" | "isEnabled"> = {
	isPlaceholderData: false,
	isRefetchError: false,
	error: null,
	data: undefined,
};

const IDLE: ReadAnswer = {
	...ANSWER,
	status: "pending",
	fetchStatus: "idle",
	isEnabled: false,
};

const COMING: ReadAnswer = {
	...ANSWER,
	status: "pending",
	fetchStatus: "fetching",
	isEnabled: true,
};

const answers = new WeakMap<MutationState, ReadAnswer>();

function answerOf(state: MutationState): ReadAnswer {
	const known = answers.get(state);
	if (known) return known;
	if (state.status === "error") drew(state.error);
	const answer: ReadAnswer =
		state.status === "idle"
			? IDLE
			: state.status === "pending"
				? { ...COMING, fetchStatus: state.isPaused ? "paused" : "fetching" }
				: state.status === "error"
					? {
							...ANSWER,
							status: "error",
							fetchStatus: "idle",
							isEnabled: true,
							error: state.error,
						}
					: {
							...ANSWER,
							status: "success",
							fetchStatus: "idle",
							isEnabled: true,
							data: state.data,
						};
	answers.set(state, answer);
	return answer;
}

/** A send read's answer: its latest send's state, whose failure it draws; with none, waiting where the hook sends it itself and idle otherwise. */
export function sendAnswer(
	cache: MutationCache,
	read: Query<unknown>,
): ReadAnswer {
	const sent = latestSend(cache, read);
	if (sent) return answerOf(sent.state);
	return optionsOf(read).once ? COMING : IDLE;
}

/** The writes a client has in flight by target: `after` runs `work` once every earlier write to any of `targets` settled, so conflicting writes reach the server in the order they were sent. */
export function createLanes(): <T>(
	targets: readonly string[],
	work: () => Promise<T>,
) => Promise<T> {
	const lanes = new Map<string, Promise<unknown>>();
	return (targets, work) => {
		const ahead = targets.flatMap((target) => lanes.get(target) ?? []);
		const mine = Promise.allSettled(ahead).then(work);
		const settled = mine.then(
			() => undefined,
			() => undefined,
		);
		for (const target of targets) lanes.set(target, settled);
		void settled.then(() => {
			for (const target of targets) {
				if (lanes.get(target) === settled) lanes.delete(target);
			}
		});
		return mine;
	};
}
