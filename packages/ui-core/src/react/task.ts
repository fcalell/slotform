import {
	createContext,
	useEffect,
	useId,
	useLayoutEffect,
	useState,
} from "react";
import type { ProcedureSchema } from "../form.ts";
import type { ScopeIds } from "../scope.ts";
import { openTaskKey, type TaskIdentity, taskKey } from "../task.ts";
import { ask } from "./confirm.ts";
import { usePort } from "./port.ts";
import { useScopeIds } from "./scope.ts";
import { useWords } from "./words.ts";

/** Where the app's calls go: the installation it talks to, by a name of its own, and that server's origin. */
export type Destination = Pick<TaskIdentity, "installation" | "origin">;

/** The destination the screens below talk to, which an app that switches servers sets; without one it is the page's own. */
export const DestinationContext = createContext<Destination | undefined>(
	undefined,
);

/** What a host says its task is: the operation it sends with the input its screen supplies, or for a task whose acts send their own, the `subject` it is about. */
export interface TaskTerms {
	operation?: string;
	given?: Readonly<Record<string, unknown>>;
	subject?: unknown;
}

/** The task a host stands for: the props it was opened over, held while its edits stand and the host is handed another subject. */
export interface HeldTask<T, S> {
	readonly shown: T;
	readonly key: string;
	readonly identity: TaskIdentity;
	readonly state: S;
}

const omit = (
	given: Readonly<Record<string, unknown>>,
	keys: readonly (string | null)[],
) =>
	Object.fromEntries(
		Object.entries(given).filter(
			([key, value]) => !keys.includes(key) && value !== undefined,
		),
	);

function subjectOf(
	entry: ProcedureSchema | undefined,
	{ given = {}, subject }: TaskTerms,
): unknown {
	if (subject !== undefined) return subject;
	const records = Object.entries(entry?.records ?? {}).filter(
		([, field]) => given[field] !== undefined,
	);
	if (records.length > 0)
		return Object.fromEntries(
			records.map(([entity, field]) => [entity, given[field]]),
		);
	const rest = omit(given, [
		entry?.scope ?? null,
		entry?.revisionField ?? null,
	]);
	return Object.keys(rest).length > 0 ? rest : null;
}

/** A host's task: bound to its caller, scope, operation, subject and purpose as it opens, the same however the host is presented. Another subject ends it, asking first where it stands `edited` and showing the old one until the viewer answers; a caller or scope that is lost ends it at once. */
export function useTask<T, S>(
	given: T,
	host: {
		open: boolean;
		terms: (given: T) => TaskTerms;
		create: () => S;
		edited: (state: S) => boolean;
		release: (state: S) => void;
	},
): HeldTask<T, S> {
	const { open, terms, create, edited, release } = host;
	const port = usePort();
	const words = useWords();
	const ids = useScopeIds();
	const own = useId();
	const [visit, setVisit] = useState({ open, count: 0 });
	if (visit.open !== open)
		setVisit({ open, count: visit.count + (open ? 1 : 0) });
	const said = terms(given);
	const entry =
		said.operation === undefined ? undefined : port.schemaOf(said.operation);
	const scopeKey = entry?.scope ?? null;
	const scope =
		scopeKey === null
			? null
			: { key: scopeKey, id: said.given?.[scopeKey] ?? ids[scopeKey] };
	const caller = port.useCaller(scope);
	const subject = subjectOf(entry, said);
	const made: TaskIdentity = {
		...caller,
		scope: (scope
			? { ...ids, [scope.key]: String(scope.id) }
			: ids) as ScopeIds,
		operation: said.operation ?? null,
		subject,
		purpose:
			said.operation === undefined
				? "act"
				: subject === null
					? "create"
					: "edit",
		visit: subject === null ? `${own}:${visit.count}` : null,
	};
	const key = openTaskKey(made);
	const [held, setHeld] = useState(() => ({
		key,
		identity: made,
		given,
		state: create(),
	}));
	let now = held;
	if (key === held.key) {
		now = { ...held, given, identity: made };
	} else if (
		!open ||
		caller.generation !== held.identity.generation ||
		!edited(held.state)
	) {
		now = { key, identity: made, given, state: create() };
		setHeld(now);
	}
	useLayoutEffect(() => {
		if (key === held.key) held.given = given;
	});
	const { state } = now;
	useEffect(() => () => release(state), [state, release]);
	useEffect(() => {
		if (!open) release(state);
	}, [open, state, release]);
	const waits = now.key !== key;
	useEffect(() => {
		if (!waits) return;
		const asked = ask({
			title: words.discardEdit,
			sentence: words.editUnsaved,
			act: { label: words.discard, destructive: true },
			cancel: words.keepEditing,
		});
		let current = true;
		void asked.answer.then((answer) => {
			if (!current || answer !== "taken") return;
			release(state);
			setHeld((was) => ({ ...was, key: "" }));
		});
		return () => {
			current = false;
			asked.withdraw();
		};
	}, [waits, key, state, release, words]);
	return {
		shown: now.given,
		key: now.key,
		identity: now.identity,
		state,
	};
}

/** Whether the two name one task whoever opened them and when: what kept edits are restored by. */
export function sameTask(a: TaskIdentity, b: TaskIdentity): boolean {
	return taskKey(a) === taskKey(b);
}
