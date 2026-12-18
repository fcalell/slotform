import { fallbackORPCErrorMessage, ORPCError } from "@orpc/client";
import {
	type Issue,
	isThenable,
	Unreached,
	wasDrawn,
} from "@slotform/ui-core/acts";
import { dev, type Read } from "@slotform/ui-core/read";
import {
	hashKey,
	type MutationCache,
	onlineManager,
	type QueryCache,
	type QueryClient,
} from "@tanstack/react-query";

function asSentence(message: string): string {
	const body = `${message.charAt(0).toUpperCase()}${message.slice(1).replace(/[.\s]*$/, "")}`;
	return /[?!]$/.test(body) ? body : `${body}.`;
}

function segment(step: unknown): string | number {
	const key =
		typeof step === "object" && step !== null && "key" in step
			? (step as { key: unknown }).key
			: step;
	return typeof key === "number" ? key : String(key);
}

/** What the server's input schema refused: each issue's message and path from a `BAD_REQUEST` that failed validation, in the schema's order; none for any other error. */
export function issues(error: unknown): Issue[] {
	if (!(error instanceof ORPCError) || error.code !== "BAD_REQUEST") return [];
	const { data } = error;
	if (typeof data !== "object" || data === null || !("issues" in data)) {
		return [];
	}
	const listed = (data as { issues: unknown }).issues;
	if (!Array.isArray(listed)) return [];
	return listed.flatMap((item: unknown) => {
		if (typeof item !== "object" || item === null) return [];
		const { message, path } = item as { message?: unknown; path?: unknown };
		if (typeof message !== "string" || message.trim() === "") return [];
		return [
			{
				path: Array.isArray(path) ? path.map(segment) : [],
				message: asSentence(message.trim()),
			},
		];
	});
}

export function refusal(error: unknown): string | undefined {
	if (!(error instanceof ORPCError)) return undefined;
	const { status, code, message } = error;
	if (status < 400 || status >= 500) return undefined;
	const [first] = issues(error);
	if (first) return first.message;
	const text = message.trim();
	if (text === "" || text === fallbackORPCErrorMessage(code, undefined)) {
		return undefined;
	}
	return asSentence(text);
}

export function retries(error: unknown): boolean {
	if (error instanceof Unreached) return false;
	if (!(error instanceof ORPCError)) return true;
	const { status } = error;
	if (status === 408 || status === 429) return true;
	return status < 400 || status >= 500;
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
	reads: readonly Read<unknown>[],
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
