import { useCallback, useMemo } from "react";
import {
	type Drawn,
	planSelections,
	type Query,
	type ReadAnswer,
	type ReadPhase,
	readState,
	readsOf,
	type Selection,
} from "../read.ts";
import { usePort } from "./port.ts";

type Unwrap<D> = D extends Selection<infer T> ? T : D;

interface QueryState<T> {
	data: T | undefined;
	status: ReadPhase;
	error: unknown;
	refreshing: boolean;
}

const RANK: readonly ReadPhase[] = [
	"missing",
	"failed",
	"waiting",
	"idle",
	"ready",
];

/** Asks the queries under a selection again, for an explicit Refresh; settles when every refetch does. */
export function useRefresh(): (selection: Selection<unknown>) => Promise<void> {
	const port = usePort();
	return useCallback(
		async (selection) => {
			await Promise.all(readsOf(selection).map((read) => port.retry(read)));
		},
		[port],
	);
}

/** Whether the network is reachable now, as the binding reads it: a send made while it is not is held as unreached. */
export function useOnline(): boolean {
	return usePort().useOnline();
}

/** Observes a query, or a selection over queries, as its state; a selector runs only over real answers. */
export function useQuery<T>(selection: Selection<T>): QueryState<T> {
	const port = usePort();
	const plan = useMemo(() => planSelections([selection]), [selection]);
	const state = useCallback(
		(answers: readonly ReadAnswer[]): QueryState<T> => {
			const [drawn] = plan.draw(answers);
			const states = answers.map((answer, at) =>
				readState(answer, (plan.reads[at] as Query<unknown>).missing),
			);
			const phases = new Set(states.map((s) => s.phase));
			return {
				data: drawn && !drawn.painted ? (drawn.value as T) : undefined,
				status: RANK.find((phase) => phases.has(phase)) ?? "ready",
				error: answers.find((answer) => answer.status === "error")?.error,
				refreshing: states.some((s) => s.busy),
			};
		},
		[plan],
	);
	return port.useReads(
		plan.reads.map((read) => ({ read })),
		state,
	);
}

export function useSelections<const V extends readonly unknown[]>(
	values: V,
): {
	readonly [K in keyof V]: Drawn<Unwrap<V[K]>>;
} {
	const port = usePort();
	const plan = useMemo(() => planSelections(values), [values]);
	return port.useReads(plan.queries("draws"), plan.draw) as never;
}

export function useDrawsFailure(values: readonly unknown[]): void {
	const port = usePort();
	const plan = useMemo(() => planSelections(values), [values]);
	port.useReads(
		plan.painted.map((read) => ({
			read,
			role: "holds" as const,
			silent: true,
		})),
		NOTHING,
	);
}

const NOTHING = () => undefined;
