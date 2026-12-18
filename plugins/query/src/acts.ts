import { outcomeOf } from "@slotform/api/client";
import type { Refusal } from "@slotform/api/operation";
import {
	type Issue,
	isThenable,
	Unreached,
	wasDrawn,
} from "@slotform/ui-core/acts";
import type { ActOutcome } from "@slotform/ui-core/react/port";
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
	if (error instanceof Unreached) return false;
	const outcome = outcomeOf(error);
	return (
		outcome === null ||
		outcome.status === "applied" ||
		outcome.status === "unknown"
	);
}

/** What an act's rejection proves, when an operation answered it; undefined for a local callback's own error. */
export function outcome(error: unknown): ActOutcome | undefined {
	if (error instanceof Unreached) return "failed";
	return outcomeOf(error)?.status;
}

export function retries(error: unknown): boolean {
	if (error instanceof Unreached) return false;
	const outcome = outcomeOf(error);
	if (outcome === null) return true;
	if (outcome.status === "refused") return outcome.refusal.reason === "limited";
	return outcome.status === "failed";
}

export function heldAct(cache: MutationCache, onAct: () => unknown): unknown {
	if (!dev()) return onAct();
	const seen = new Set(cache.getAll());
	const result = onAct();
	if (isThenable(result)) return result;
	for (const mutation of cache.getAll()) {
		if (seen.has(mutation)) continue;
		console.error(
			`The act started the mutation ${nameOf(mutation)} and returned no promise. Return mutateAsync's promise so the act holds it.`,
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
		const error = event.action.error;
		setTimeout(() => {
			if (wasDrawn(error)) return;
			console.error(
				`The mutation ${nameOf(event.mutation)} failed and nothing drew its failure. Return mutateAsync's promise from an act, or give the mutation an onError.`,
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

export function guardReach(client: QueryClient): void {
	if (!onlineManager.isOnline()) throw new Unreached();
	for (const query of client.getQueryCache().getAll()) {
		const reach = query.meta?.reach as Reach | undefined;
		if (reach === undefined || query.state.data === undefined) continue;
		if (reach(query.state.data)) throw new Unreached();
	}
}
