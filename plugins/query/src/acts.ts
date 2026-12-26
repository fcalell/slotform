import { outcomeOf } from "@slotform/api/client";
import type { Refusal } from "@slotform/api/operation";
import {
	CallerGone,
	type Issue,
	isThenable,
	Unreached,
	wasDrawn,
} from "@slotform/ui-core/acts";
import {
	type Acted,
	type ActOutcome,
	neverSent,
	type Submitting,
} from "@slotform/ui-core/react/port";
import { dev, type Query } from "@slotform/ui-core/read";
import {
	hashKey,
	type MutationCache,
	onlineManager,
	type QueryCache,
	type QueryClient,
} from "@tanstack/react-query";

/** The refusal `error` carries, when the server refused the call. */
export function refusalOf(error: unknown): Refusal | null {
	const outcome = outcomeOf(error);
	return outcome?.status === "refused" ? outcome.refusal : null;
}

function asSentence(message: string): string {
	const body = `${message.charAt(0).toUpperCase()}${message.slice(1).replace(/[.\s]*$/, "")}`;
	return /[?!]$/.test(body) ? body : `${body}.`;
}

/** What the server refused in the input: each issue's message and path, in the schema's order; none for any other outcome. */
export function issues(error: unknown): Issue[] {
	const outcome = outcomeOf(error);
	if (outcome?.status !== "refused") return [];
	return outcome.refusal.issues.flatMap((issue) =>
		issue.message.trim() === ""
			? []
			: [{ path: [...issue.path], message: asSentence(issue.message.trim()) }],
	);
}

export function refusal(error: unknown): string | undefined {
	const outcome = outcomeOf(error);
	if (outcome?.status !== "refused") return undefined;
	const [first] = issues(error);
	if (first) return first.message;
	const text = outcome.refusal.message.trim();
	return text === "" ? undefined : asSentence(text);
}

/** Whether a mutation that threw may have applied: its request may have reached the server and no outcome said otherwise (lost connection, `applied`, `unknown`). A refusal, a failure before the handler, a decision and a send that never left say it did not. */
export function mayHaveApplied(error: unknown): boolean {
	if (neverSent(error)) return false;
	const outcome = outcomeOf(error);
	return (
		outcome === null ||
		outcome.status === "applied" ||
		outcome.status === "unknown"
	);
}

/** What an act's rejection proves, when an operation answered it; undefined for a local callback's own error. */
export function outcome(error: unknown): ActOutcome | undefined {
	if (neverSent(error)) return "failed";
	return outcomeOf(error)?.status;
}

/** Whether the failure proves the write did not run and it is worth sending again unchanged: the server was out of reach, was limiting the caller or failed before it started. Never where it was sent and nothing came back. */
export function retries(error: unknown): boolean {
	if (error instanceof Unreached) return true;
	const outcome = outcomeOf(error);
	if (outcome?.status === "refused")
		return outcome.refusal.reason === "limited";
	return outcome?.status === "failed";
}

const repeatable = new WeakSet<object>();

/** Whether the callback that a failed send came from is worth calling again: that send was the only one it had started, and it did not run. */
export const repeats = (error: unknown): boolean =>
	typeof error === "object" &&
	error !== null &&
	repeatable.has(error) &&
	retries(error);

let deciding = false;
let hearing: Submitting["held"];
let started: { sends: number } | undefined;

/** Counts a send among those the act calling now started; what it returns marks the send's rejection where it was the only one. */
export function countSend(): (error: object) => void {
	const act = started;
	if (!act) return () => {};
	act.sends += 1;
	return (error) => {
		if (act.sends === 1) repeatable.add(error);
	};
}

/** Who hears of a send made now being held: the host whose act or control is calling. */
export const heldBy = (): Submitting["held"] => hearing;

/** Throws where a confirmed act's `onAct` sends a mutation: what was confirmed reviewed no write. */
export function guardDecision(operation: string): void {
	if (deciding)
		throw new Error(
			`A confirmed act sent ${operation} from its onAct. Give the act \`send\`, so its confirmation reviews what is sent.`,
		);
}

export function heldAct(
	cache: MutationCache,
	onAct: () => unknown,
	{ confirmed = false, held }: Acted = {},
): unknown {
	const seen = new Set(dev() ? cache.getAll() : []);
	deciding = confirmed;
	hearing = held;
	started = { sends: 0 };
	let result: unknown;
	try {
		result = onAct();
	} finally {
		deciding = false;
		hearing = undefined;
		started = undefined;
	}
	if (!dev() || isThenable(result)) return result;
	for (const mutation of cache.getAll()) {
		if (seen.has(mutation)) continue;
		console.error(
			`The act started the mutation ${nameOf(mutation)} and returned no promise. Return the send's promise so the act holds it.`,
		);
	}
	return result;
}

function nameOf(mutation: { options: { mutationKey?: readonly unknown[] } }) {
	const key = mutation.options.mutationKey;
	return key ? hashKey(key) : "(no mutation key)";
}

export function watchActs(cache: MutationCache): () => void {
	if (!dev()) return () => {};
	return cache.subscribe((event) => {
		if (event.type !== "updated" || event.action.type !== "error") return;
		if (event.mutation.options.onError !== undefined) return;
		const { error } = event.action;
		if (error instanceof CallerGone) return;
		setTimeout(() => {
			if (wasDrawn(error)) return;
			console.error(
				`The mutation ${nameOf(event.mutation)} failed and nothing drew its failure. Return the send's promise from an act, or draw its \`sent\`.`,
			);
		}, 0);
	});
}

export function whenReconciled(
	cache: QueryCache,
	reads: readonly Query<unknown>[],
	since: number,
): Promise<void> {
	const watching = reads.filter((r) => r.kind !== "stream");
	const open = () =>
		watching.some((r) => {
			const query = cache.find({ queryKey: r.options.queryKey, exact: true });
			if (!query) return false;
			const { fetchStatus, dataUpdatedAt, errorUpdatedAt } = query.state;
			if (fetchStatus !== "idle") return true;
			return errorUpdatedAt >= since && errorUpdatedAt > dataUpdatedAt;
		});
	if (!open()) return Promise.resolve();
	return new Promise((resolve) => {
		const stop = cache.subscribe(() => {
			if (open()) return;
			stop();
			resolve();
		});
	});
}

export type Reach = (data: unknown) => boolean;

export function guardReach(
	client: QueryClient,
	installation: string | undefined,
): void {
	if (!onlineManager.isOnline()) throw new Unreached();
	for (const query of client.getQueryCache().getAll()) {
		const reach = query.meta?.reach as Reach | undefined;
		if (reach === undefined || query.state.data === undefined) continue;
		if (query.meta?.installation !== installation) continue;
		if (reach(query.state.data)) throw new Unreached();
	}
}
