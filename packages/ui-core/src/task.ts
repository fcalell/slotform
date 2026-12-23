import { stable } from "./plain.ts";
import type { ScopeIds } from "./scope.ts";

/** Who the client acts as: the `installation` it talks to, by its `origin`, the signed-in `principal` (undefined until the session answered, null signed out) and the `generation` of that caller, renewed when the caller, its authority or its scope is lost, a new sign-in of the same person included. */
export interface Caller {
	readonly installation: string;
	readonly origin: string;
	readonly principal: string | null | undefined;
	readonly generation: string;
}

/** What a task is bound to while it is open: its caller, the scope it acts in, the operation it sends, the record it is about and what it is for. A sheet docked or modal is one task. */
export interface TaskIdentity extends Caller {
	readonly scope: ScopeIds;
	/** The mutation the task sends, none where its host's acts send their own. */
	readonly operation: string | null;
	readonly subject: unknown;
	readonly purpose: string;
	/** This opening of a creation, which has no record to tell it from another; null for any other task. */
	readonly visit: string | null;
}

/** Names the task across callers' generations and visits, for an app that keeps its unfinished edits: the same person, on the same installation, doing the same thing to the same record. */
export function taskKey(task: TaskIdentity): string {
	return stable([
		task.installation,
		task.origin,
		task.principal ?? null,
		task.scope,
		task.operation,
		task.subject,
		task.purpose,
	]);
}

/** Names the task while it is open: another generation of its caller is another task. */
export function openTaskKey(task: TaskIdentity): string {
	return stable([
		task.generation,
		task.scope,
		task.operation,
		task.subject,
		task.purpose,
		task.visit,
	]);
}

export type KeptValue = string | boolean | readonly string[] | null;

/** A form's unfinished edits as plain data an app may store: the task they belong to, the record's revision and the values they were made from, and each edited field's value, null for one left empty. `omitted` names the edited fields that are never kept: a secret, a picked file. */
export interface KeptEdits {
	readonly task: TaskIdentity;
	readonly revision: string | undefined;
	readonly base: Readonly<Record<string, KeptValue>>;
	readonly edits: Readonly<Record<string, KeptValue>>;
	readonly omitted: readonly string[];
}
