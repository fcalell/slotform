import { createContext, createElement, type ReactNode, use } from "react";
import { CallerGone, type Issue, Unreached, Withdrawn } from "../acts.ts";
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
import { SecretSpent } from "../secret.ts";
import type { Caller } from "../task.ts";

/** How a hook's sends are followed: `key` names whose send `sent` reads, so a send under another key leaves it idle; `urgent` sends ahead of the writes still waiting their turn, for a mutation that stops or cancels one. */
export interface SendHow {
	key?: string;
	urgent?: boolean;
}

/** A mutation's send, its promise settling with the mutation, and `sent`, the latest send under the hook's key as a read. */
export type Sending<I, O> = ((input: I) => Promise<O>) & {
	readonly sent: Query<O>;
};

/** What a command stands for once its scope and input are resolved: what a confirmation reviews and a queued write is checked against. */
export interface Review {
	readonly operation: string;
	/** The revision of the operation's contract. */
	readonly contract: string;
	readonly scope: { readonly key: string; readonly id: unknown } | null;
	/** The records the call names, by entity. */
	readonly targets: Readonly<Record<string, unknown>>;
	readonly input: unknown;
	readonly generation: string;
}

/** How one deliberate send goes out. */
export interface Submitting {
	/** The submission a Retry of an unchanged act repeats; without it the send is a submission of its own, however equal its input. */
	submission?: string;
	urgent?: boolean;
	/** Asked when the write's turn comes and again once its input is ready: `false` withdraws it. */
	stands?: () => boolean;
	/** Makes the input to send from the reviewed one when the write's turn comes: a file read, the revision an earlier write of the same edit produced. */
	prepare?: (input: unknown) => unknown;
	/** Hears the revision the write produced as it is acknowledged, before any read refreshes. */
	acknowledged?: (output: unknown, revision: string | undefined) => void;
	/** Hears that the write is held behind one whose outcome is not known, with what discards it unsent, and undefined once it is held no more. */
	held?: (discard: (() => void) | undefined) => void;
}

/** What a host says of the call it makes. */
export interface Acted {
	/** A decision was taken for it, so a mutation it sends throws: the decision reviewed no write. */
	confirmed?: boolean;
	/** Hears that a write it sends is held. */
	held?: Submitting["held"];
}

/** A rejected mutation's outcome as an act reads it. */
export type ActOutcome =
	"refused" | "decision" | "applied" | "unknown" | "failed";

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
	/** A hook: who the client acts as now, a scope's loss renewing the generation for what acts in it. */
	useCaller: (scope: { key: string; id: unknown } | null) => Caller;
	/** The generation `useCaller` answers with now, for work that ends after its component left. */
	generation: (scope: { key: string; id: unknown } | null) => string;
	/** The command as it would be sent now; throws where a scope it needs is missing or its input names another. */
	review: (mutation: Mutation, input: unknown) => Review;
	/** A hook: the send of the mutation and the latest send's state as a read, idle before it, waiting while it is in flight, failed with its refusal and answered with its result. Each call is a submission of its own. */
	useSend: <I, O>(
		mutation: Mutation | undefined,
		how?: SendHow,
	) => Sending<I, O>;
	/** Whether the read's fetch running now is its next page's. */
	fetchingNext: (read: Query<unknown>) => boolean;
	/** A hook: whether the binding reads the network as reachable now, the state that holds a send as unreached. */
	useOnline: () => boolean;
	/** Fetches the read again; settles when the refetch does. A send is never sent again by it. */
	retry: (read: Query<unknown>) => Promise<unknown>;
	/** Asks the read afresh and answers with what it says now, for a press that acts on it. */
	ask: <T>(read: Query<T>) => Promise<T>;
	/** Loads the window read's pages a scroller shows that are not loaded, each once; rejects when one failed, which is asked again when the scroller comes back to it or on `again`. */
	ensurePages: (
		read: Query<unknown>,
		pages: readonly number[],
		again?: boolean,
	) => Promise<void>;
	/** Loads the window read's page past its reach and draws it, keeping every page below; rejects when it failed. */
	extend: (read: Query<unknown>) => Promise<void>;
	/** Resolves once these reads stand reconciled with a write sent at `since`: each one's fetch is over and, where it was fetched again since, it answered; a refresh that failed waits for the read's next answer, since the write stands while the read is stale. */
	reconciled: (
		reads: readonly Query<unknown>[],
		since: number,
	) => Promise<void>;
	/** Sends the mutation with the input outside a hook (an act's `send`, a form's submit), after every write the caller sent before it unless it is urgent. */
	send: (
		mutation: Mutation,
		input: unknown,
		how?: Submitting,
	) => Promise<unknown>;
	/** Sends the mutation and answers its send as a read, for the sheet a press opens over it. */
	start: (
		mutation: Mutation,
		input: unknown,
		how?: Submitting,
	) => Query<unknown>;
	/** The submission a rejection belongs to. */
	submissionOf: (error: unknown) => string | undefined;
	/** Asks what became of the submission whose outcome is unknown, without sending it again: rejects with what the evidence proves, or with the same unknown outcome. Undefined where the app answers no status. */
	check: (error: unknown) => (() => Promise<never>) | undefined;
	/** What an act's rejection proves, when an operation answered it: `failed` covers a send that never left; undefined is a local callback's own error. */
	outcome: (error: unknown) => ActOutcome | undefined;
	/** Calls an act's `onAct` and returns what it returns; in dev, names a mutation the call started and returned no promise for. */
	act: (onAct: () => unknown, how?: Acted) => unknown;
	/** The binding's own context around a tree drawn outside its provider (a native sheet's portal). */
	carry: (children: ReactNode) => ReactNode;
	/** The sentence a failed act's rejection reads as when the server worded it for the viewer; undefined for every other failure. */
	refusal: (error: unknown) => string | undefined;
	/** Whether a failed act is worth running again as it stands. */
	retries: (error: unknown) => boolean;
	/** Whether an act's `onAct` is worth running again as it stands: the one mutation it sent as it was called did not run. */
	repeats: (error: unknown) => boolean;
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

/** Whether the rejection proves nothing left the client. */
export function neverSent(error: unknown): boolean {
	return (
		error instanceof Unreached ||
		error instanceof Withdrawn ||
		error instanceof CallerGone ||
		error instanceof SecretSpent
	);
}

const UNSENT = queryOf<never>({ queryKey: ["slotform", "send"] }, "unbound", {
	kind: "send",
	missing: () => false,
});
function unbound(what: string): never {
	throw unboundError(what);
}

const NO_CALLER: Caller = Object.freeze({
	installation: "",
	origin: "",
	principal: undefined,
	generation: "",
});

const UNBOUND: ReadPort = {
	useCaller: () => NO_CALLER,
	generation: () => NO_CALLER.generation,
	review: () => unbound("An act's send"),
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
	ask: (read) => unbound(`The read ${read.key}`),
	ensurePages: (read) => unbound(`The read ${read.key}`),
	extend: (read) => unbound(`The read ${read.key}`),
	reconciled: (reads) => {
		const [first] = reads;
		return first ? unbound(`The read ${first.key}`) : Promise.resolve();
	},
	send: () => Promise.reject(unboundError("An act's send")),
	start: () => unbound("An act's send"),
	submissionOf: () => undefined,
	check: () => undefined,
	outcome: (error) => (neverSent(error) ? "failed" : undefined),
	act: (onAct) => onAct(),
	carry: (children) => children,
	refusal: () => undefined,
	retries: () => false,
	repeats: () => false,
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
