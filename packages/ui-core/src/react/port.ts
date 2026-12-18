import { createContext, createElement, type ReactNode, use } from "react";
import { type Issue, Unreached } from "../acts.ts";
import type { Can, Mutation, ProcedureSchema } from "../form.ts";
import {
	type More,
	type Observed,
	type Query,
	queryOf,
	type ReadAnswer,
	type Selection,
	type WindowState,
} from "../read.ts";

/** How a hook's sends are followed: `key` names whose send `sent` reads, so a send under another key leaves it idle; `once` sends the mutation, with no input, once for each `key` the hook renders with, and again when the caller changes. */
export interface SendHow {
	key?: string;
	once?: boolean;
}

/** A mutation's send, its promise settling with the mutation, and `sent`, the latest send under the hook's key as a read. */
export type Sending<I, O> = ((input: I) => Promise<O>) & {
	readonly sent: Query<O>;
};

/** A rejected mutation's outcome as an act reads it. */
export type ActOutcome =
	| "refused"
	| "decision"
	| "applied"
	| "unknown"
	| "failed";

export interface ReadPort {
	/** A hook: observes the reads, each in its `role` and mounted without redrawing where `silent`, and answers `combine` over their answers in order. */
	useReads: <R>(
		observed: readonly Observed[],
		combine: (answers: readonly ReadAnswer[]) => R,
	) => R;
	/** A hook: a window read's state, observed without fetching, the previous query's kept (`kept`) until the new one has its first page, unless the read's lifetime is `observed`. */
	useWindowState: (read: Query<unknown> | undefined) => {
		state: WindowState | undefined;
		kept: boolean;
	};
	/** A hook: a pages read's next page, observed without fetching. */
	useNextPage: (read: Query<unknown>) => More;
	/** A hook: the send of the mutation and the latest send's state as a read, idle before it, waiting while it is in flight, failed with its refusal and answered with its result. A send again with the same input after one whose outcome is unknown is the same submission, under the same id. */
	useSend: <I, O>(
		mutation: Mutation | undefined,
		how?: SendHow,
	) => Sending<I, O>;
	/** Whether the read's fetch running now is its next page's. */
	fetchingNext: (read: Query<unknown>) => boolean;
	/** A hook: whether the binding reads the network as reachable now, the state that holds a send as unreached. */
	useOnline: () => boolean;
	/** Fetches the read again; settles when the refetch does. */
	retry: (read: Query<unknown>) => Promise<unknown>;
	/** Loads the window read's pages a scroller shows that are not loaded, each once; rejects when one failed. */
	ensurePages: (
		read: Query<unknown>,
		pages: readonly number[],
	) => Promise<void>;
	/** Loads the window read's page past its reach and draws it, keeping every page below; rejects when it failed. */
	extend: (read: Query<unknown>) => Promise<void>;
	/** Resolves once these reads stand reconciled with a write sent at `since`: each one's fetch is over and, where it was fetched again since, it answered; a refresh that failed waits for the read's next answer, since the write stands while the read is stale. */
	reconciled: (
		reads: readonly Query<unknown>[],
		since: number,
	) => Promise<void>;
	/** Sends the mutation with the input outside a hook (an act's `send`): a send again with the same input after an outcome that may have applied is the same submission. */
	send: (mutation: Mutation, input: unknown) => Promise<unknown>;
	/** What an act's rejection proves, when an operation answered it: `failed` covers a send that never left; undefined is a local callback's own error. */
	outcome: (error: unknown) => ActOutcome | undefined;
	/** Calls an act's `onAct` and returns what it returns; in dev, names a mutation the call started and returned no promise for. */
	act: (onAct: () => unknown) => unknown;
	/** The binding's own context around a tree drawn outside its provider (a native sheet's portal). */
	carry: (children: ReactNode) => ReactNode;
	/** The sentence a failed act's rejection reads as when the server worded it for the viewer; undefined for every other failure. */
	refusal: (error: unknown) => string | undefined;
	/** Whether a failed act is worth running again as it stands. */
	retries: (error: unknown) => boolean;
	/** What the procedure's input schema refused in a rejection, each issue with the path of its value; none for any other failure. */
	issues: (error: unknown) => readonly Issue[];
	/** The procedure's entry in the generated schema by its dotted path, or undefined before the first `slotform generate`. */
	schemaOf: (path: string) => ProcedureSchema | undefined;
	/** Whether the caller may do the action on the subject in the organization (none answers no), as a selection that paints while the caller's rules load. */
	may: (organizationId: string | undefined, can: Can) => Selection<boolean>;
	/** Starts the reads a route file's `preload` export names, given the route's params; a route file with none starts nothing. */
	warm: (route: object, params: object) => void;
}

function unboundError(what: string): Error {
	return new Error(
		`${what} needs the query binding: wrap the app in \`QueryProvider\` from \`@slotform/query/tanstack-query\`.`,
	);
}

const UNSENT = queryOf<never>({ queryKey: ["slotform", "send"] }, "unbound", {
	kind: "send",
	missing: () => false,
});
function unbound(what: string): never {
	throw unboundError(what);
}

const UNBOUND: ReadPort = {
	useReads: (observed, combine) =>
		observed.length === 0
			? combine([])
			: unbound(`The read ${observed[0]?.read.key}`),
	useWindowState: (read) =>
		read ? unbound(`The read ${read.key}`) : { state: undefined, kept: false },
	useNextPage: (read) => unbound(`The read ${read.key}`),
	useSend: () =>
		Object.assign(() => unbound("A form's send"), { sent: UNSENT }),
	fetchingNext: (read) => unbound(`The read ${read.key}`),
	useOnline: () => true,
	retry: (read) => unbound(`The read ${read.key}`),
	ensurePages: (read) => unbound(`The read ${read.key}`),
	extend: (read) => unbound(`The read ${read.key}`),
	reconciled: (reads) => {
		const [first] = reads;
		return first ? unbound(`The read ${first.key}`) : Promise.resolve();
	},
	send: () => Promise.reject(unboundError("An act's send")),
	outcome: (error) => (error instanceof Unreached ? "failed" : undefined),
	act: (onAct) => onAct(),
	carry: (children) => children,
	refusal: () => undefined,
	retries: (error) => !(error instanceof Unreached),
	issues: () => [],
	schemaOf: (path) => unbound(`The schema of ${path}`),
	may: (_organizationId, can) => unbound(`The ability to ${can.join(" ")}`),
	warm: () => {},
};

const ReadPortContext = createContext<ReadPort>(UNBOUND);

/** Puts the port in reach of every hook below it. */
export function PortProvider(props: { port: ReadPort; children?: ReactNode }) {
	return createElement(ReadPortContext, { value: props.port }, props.children);
}

/** The port the provider above holds, or the one with no binding. */
export function usePort(): ReadPort {
	return use(ReadPortContext);
}
