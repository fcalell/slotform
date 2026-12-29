import {
	type CallContext,
	type ClientConfig,
	isMissing,
	OutcomeError,
	outcomeOf,
} from "@slotform/api/client";
import type { Outcome } from "@slotform/api/operation";
import {
	type Change,
	readsMeet,
	recordsOf,
	type ScopeOfCall,
} from "@slotform/api/query-invalidation";
import { CallerGone, drew, placed, Withdrawn } from "@slotform/ui-core/acts";
import type { Mutation } from "@slotform/ui-core/form";
import type { Review, Submitting } from "@slotform/ui-core/react/port";
import {
	planSelections,
	type Query,
	queryOf,
	type ReadAnswer,
	type ReadOptions,
	type Selection,
} from "@slotform/ui-core/read";
import { mergeScope, type ScopeIds } from "@slotform/ui-core/scope";
import {
	hashKey,
	type Mutation as Kept,
	type MutationState,
	onlineManager,
	type QueryClient,
} from "@tanstack/react-query";
import { countSend, guardReach, heldBy, mayHaveApplied } from "./acts.ts";
import { type Callers, provesLeft } from "./caller.ts";
import { createWriteQueue } from "./queue.ts";
import { isStreamQuery, queryOptionsOf } from "./read.ts";

/** What `api.x.mutation()` carries: the call and whose operation it is. */
export interface CommandOptions extends Binding {
	readonly call: (input: unknown, context: CallContext) => Promise<unknown>;
}

/** Whose operations an `api` calls: the scope ids it fixes, `lenient` where an operation may lack its scope in them, and the installation they are asked of. */
export interface Binding {
	readonly ids: ScopeIds;
	readonly lenient: boolean;
	readonly installation: string | undefined;
}

/** Where a submission was sent: its scope, and its installation where the app speaks to several. */
export interface SentTo {
	readonly scope: ScopeOfCall | null;
	readonly installation: string | undefined;
}

/** What the mutation cache keeps of a send: which submission of which operation it is, over which records. Never its input. */
export interface Submitted extends SentTo {
	readonly submission: string;
	readonly operation: string;
	readonly targets: Readonly<Record<string, unknown>>;
}

type Send = Kept<unknown, Error, Submitted>;

/** The latest send a read follows. */
export interface Slot {
	current: Send | undefined;
}

interface SendOptions extends ReadOptions {
	readonly queryKey: readonly unknown[];
	readonly slot: Slot;
}

/** The read of the sends `slot` follows, the latest one's state as its answer. */
export function sendRead<O>(
	queryKey: readonly unknown[],
	slot: Slot,
): Query<O> {
	const options: SendOptions = { queryKey, slot };
	return queryOf<O>(options, hashKey(queryKey), {
		kind: "send",
		missing: isMissing,
	});
}

/** What is certain of a failed mutation that did not run, and the way to send it again. */
export interface NotRun {
	/** `unsent`: it never left this client, as when the server is out of reach. `answered`: the server said, or its record of the submission shows, that nothing was applied. */
	readonly because: "unsent" | "answered";
	/** Sends it once more with the same input: as the same submission where it was never sent, as a new one where the server already answered it. It settles as any send does, and a second call answers the first one's send. */
	again(): Promise<unknown>;
}

const notRuns = new WeakMap<object, NotRun>();

/** What proves that the mutation `error` rejected did not run. Undefined where it may have run (sent, and its answer was lost), where it applied, and where its caller is gone. */
export function notRun(error: unknown): NotRun | undefined {
	return typeof error === "object" && error !== null
		? notRuns.get(error)
		: undefined;
}

const appliedNothing = (outcome: Outcome | null | undefined): boolean =>
	outcome?.status === "refused" ||
	outcome?.status === "failed" ||
	outcome?.status === "decision";

interface Attempt {
	readonly submission: string;
	readonly to: SentTo;
}

const attempts = new WeakMap<object, Attempt>();

/** The send a rejection belongs to. */
export const attemptOf = (error: unknown): Attempt | undefined =>
	typeof error === "object" && error !== null ? attempts.get(error) : undefined;

/** Return a read of the submission at its original destination, or undefined for an unsupported destination. The read yields undefined when no outcome is proven. */
export type SubmissionStatus = (
	submission: string,
	to: SentTo,
) => Selection<Outcome | undefined> | undefined;

export interface Commands {
	review(mutation: Mutation, input: unknown): Review;
	send(
		mutation: Mutation,
		input: unknown,
		how?: Submitting,
		slot?: Slot,
	): Promise<unknown>;
	check(error: unknown): (() => Promise<never>) | undefined;
	/** Asks again about every write in doubt as the connection comes back, and drops those of a caller who left, until the returned call. */
	watch(): () => void;
}

interface Doubt {
	readonly key: string;
	readonly submission: string;
	readonly generation: string;
	readonly change: Change;
	readonly versioned: boolean;
	acknowledged: Submitting["acknowledged"];
	retries?: WeakMap<Check, NotRun["again"]>;
	asking?: Promise<OutcomeError["outcome"] | undefined>;
	proof?: OutcomeError["outcome"];
	release?: () => void;
}

interface Check {
	readonly attempt: Attempt;
	readonly doubt: Doubt;
}

/** The one path a write to one installation takes: reviewed against the boundary's scope, queued behind the caller's earlier writes, held while one it depends on may have applied, checked again as its turn comes, sent under its submission, and settled once the reads it wrote to stand refreshed. */
export function createCommands(
	client: QueryClient,
	callers: Callers,
	schema: ClientConfig["schema"],
	status: () => SubmissionStatus | undefined,
	installation: string | undefined,
): Commands {
	const mutations = client.getMutationCache();
	const successors = new Map<string, string>();
	const queue = createWriteQueue();
	const doubts = new Map<string, Doubt>();
	const pending = new WeakMap<object, Check>();

	const standing = (submission: string): string => {
		const next = successors.get(submission);
		return next === undefined ? submission : standing(next);
	};
	const spend = (submission: string) => {
		if (!successors.has(submission))
			successors.set(submission, crypto.randomUUID());
	};

	const changeOf = (one: Review): Change => ({
		writes: schema[one.operation]?.writes ?? [],
		records: one.targets,
		scope: one.scope,
		installation,
	});
	const currentCaller = (doubt: Doubt) =>
		callers.of(doubt.change.scope ?? null).generation === doubt.generation;
	const doubtOf = (
		submission: string,
		change: Change,
		{ generation, operation }: Review,
		acknowledged: Submitting["acknowledged"],
	): Doubt => {
		const key = hashKey([generation, change.scope, submission]);
		const known = doubts.get(key);
		if (known) return known;
		const doubt: Doubt = {
			key,
			submission,
			generation,
			change,
			versioned: schema[operation]?.revisionField !== null,
			acknowledged,
			retries: new WeakMap(),
		};
		if (change.writes.length && currentCaller(doubt)) {
			doubt.release = queue.doubt(change);
			doubts.set(key, doubt);
		}
		return doubt;
	};
	const settle = (doubt: Doubt) => {
		if (doubts.get(doubt.key) === doubt) doubts.delete(doubt.key);
		doubt.release?.();
		delete doubt.release;
		doubt.acknowledged = undefined;
	};
	const answered = async <T>(read: Selection<T>): Promise<T | undefined> => {
		const plan = planSelections([read]);
		const answers = await Promise.all(
			plan.reads.map(
				async (one): Promise<ReadAnswer> => ({
					...SETTLED,
					status: "success",
					data: await client.fetchQuery({
						...queryOptionsOf(one),
						staleTime: 0,
					}),
				}),
			),
		);
		const [drawn] = plan.draw(answers);
		return drawn?.painted === false ? (drawn.value as T) : undefined;
	};
	const statusOf = (doubt: Doubt) => {
		if (!currentCaller(doubt)) return;
		try {
			return status()?.(doubt.submission, {
				scope: doubt.change.scope ?? null,
				installation,
			});
		} catch {
			return undefined;
		}
	};
	const resolve = (
		doubt: Doubt,
		found: Outcome | undefined,
	): OutcomeError["outcome"] | undefined => {
		if (!found || found.status === "unknown" || !currentCaller(doubt)) return;
		const applied = found.status === "done" || found.status === "applied";
		const revision = found.status === "done" ? found.revision : undefined;
		const proof: OutcomeError["outcome"] =
			found.status === "done" ? { status: "applied" } : found;
		if (applied) delete doubt.retries;
		else spend(doubt.submission);
		if (!applied || !doubt.versioned || revision) {
			doubt.proof = proof;
			if (applied)
				doubt.acknowledged?.(
					found.status === "done" ? found.result : undefined,
					revision,
				);
			settle(doubt);
		}
		if (applied) void refresh(doubt.change);
		return proof;
	};
	const prove = async (doubt: Doubt) => {
		if (doubt.proof) return doubt.proof;
		if (doubt.asking) return doubt.asking;
		const read = statusOf(doubt);
		if (!read) return;
		doubt.asking = answered(read)
			.then(
				(found) => resolve(doubt, found),
				() => undefined,
			)
			.finally(() => {
				delete doubt.asking;
			});
		return doubt.asking;
	};
	const look = (doubt: Doubt) => {
		const meets = readsMeet(doubt.change);
		void prove(doubt);
		void client.refetchQueries(
			{ predicate: (query) => meets(query) && !isStreamQuery(query) },
			{ cancelRefetch: false },
		);
	};

	const descriptorOf = ({ path }: Mutation) => {
		const descriptor = schema[path];
		if (!descriptor)
			throw new Error(`${path} is not an operation of this app.`);
		return descriptor;
	};

	const inScope = (mutation: Mutation, given: unknown): unknown => {
		const { ids, lenient } = mutation.options as CommandOptions;
		const { scope } = descriptorOf(mutation);
		return mergeScope(ids, given, mutation.path, scope, lenient);
	};

	const review = (mutation: Mutation, given: unknown): Review => {
		const descriptor = descriptorOf(mutation);
		const input = inScope(mutation, given);
		const scope = descriptor.scope
			? {
					key: descriptor.scope,
					id: (input as Record<string, unknown> | undefined)?.[
						descriptor.scope
					],
				}
			: null;
		return {
			operation: mutation.path,
			contract: descriptor.revision,
			scope,
			targets: recordsOf(descriptor.records, input),
			input,
			generation: callers.of(scope).generation,
		};
	};

	const refresh = async (change: Change) => {
		if (change.writes.length === 0) return;
		const meets = readsMeet(change);
		void client.invalidateQueries({
			predicate: (query) => meets(query) && isStreamQuery(query),
		});
		await client.invalidateQueries({
			predicate: (query) => meets(query) && !isStreamQuery(query),
		});
	};

	const send: Commands["send"] = async (mutation, given, how = {}, slot) => {
		const one = review(mutation, given);
		const change = changeOf(one);
		const { scope, generation } = one;
		const { call } = mutation.options as CommandOptions;
		const submission =
			how.submission === undefined
				? crypto.randomUUID()
				: standing(how.submission);
		const attempt = { submission, to: { scope, installation } };
		const held = how.held ?? heldBy();
		const alone = countSend();
		let discard = () => {};
		const discarded = new Promise<never>((_, reject) => {
			discard = () => {
				const error = new Withdrawn();
				placed(error);
				reject(error);
			};
		});
		discarded.catch(() => undefined);
		const place = how.urgent
			? undefined
			: queue.join(change, (is) => {
					held?.(is ? discard : undefined);
					if (is) for (const doubt of doubts.values()) look(doubt);
				});
		const current = () => {
			if (callers.of(scope).generation !== generation) throw new CallerGone();
			if (how.stands?.() === false) throw new Withdrawn();
		};
		const { left, stop } = callers.gone(scope, generation);
		let sent = false;
		let resent: Promise<unknown> | undefined;
		const again = () => {
			resent ??=
				callers.of(scope).generation === generation
					? send(mutation, given, { ...how, held, submission }, slot)
					: Promise.reject(new CallerGone());
			return resent;
		};
		const run = async () => {
			if (place) await Promise.race([place.turn, left, discarded]);
			current();
			guardReach(client, installation);
			let { input } = one;
			if (how.prepare) {
				input = inScope(mutation, await how.prepare(input));
				current();
			}
			let revision: string | undefined;
			sent = true;
			const output = await Promise.race([
				call(input, {
					submission,
					revised: (made) => {
						revision = made;
					},
				}),
				left,
			]);
			how.acknowledged?.(output, revision);
			return output;
		};
		const kept = mutations.build<unknown, Error, Submitted, unknown>(client, {
			mutationKey: ["slotform", one.operation],
			mutationFn: async () => {
				try {
					return await run();
				} catch (error) {
					if (
						sent &&
						error instanceof OutcomeError &&
						error.outcome.status === "unknown"
					) {
						const doubt = doubtOf(submission, change, one, how.acknowledged);
						const check = { attempt, doubt };
						doubt.retries?.set(check, again);
						pending.set(error, check);
					}
					throw error;
				} finally {
					place?.leave();
				}
			},
			networkMode: "always",
			retry: false,
			gcTime: 0,
		});
		if (slot) slot.current = kept;
		try {
			const output = await kept.execute({
				submission,
				operation: one.operation,
				scope,
				installation,
				targets: one.targets,
			});
			await Promise.race([refresh(change), left]);
			return output;
		} catch (error) {
			const outcome = outcomeOf(error);
			if (!sent && outcome?.status === "unknown") throw error;
			const answered = appliedNothing(outcome);
			if (answered) spend(submission);
			if (typeof error === "object" && error !== null) {
				alone(error);
				attempts.set(error, attempt);
				if (!(error instanceof CallerGone) && (answered || !sent))
					notRuns.set(error, {
						because: sent ? "answered" : "unsent",
						again,
					});
			}
			if (!(error instanceof CallerGone)) {
				if (scope && provesLeft(error, scope)) callers.left(scope);
				else if (sent && mayHaveApplied(error)) void refresh(change);
			}
			throw error;
		} finally {
			stop();
		}
	};

	return {
		review,
		send,
		check(error) {
			if (typeof error !== "object" || error === null) return undefined;
			const check = pending.get(error);
			if (!check) return undefined;
			const { attempt, doubt } = check;
			if (!currentCaller(doubt) || (!doubt.proof && !statusOf(doubt)))
				return undefined;
			return async () => {
				if (!currentCaller(doubt)) throw new CallerGone();
				const found = await prove(doubt);
				if (!currentCaller(doubt)) throw new CallerGone();
				const proved = new OutcomeError(found ?? { status: "unknown" });
				attempts.set(proved, attempt);
				if (!found) {
					pending.set(proved, check);
					throw proved;
				}
				const again = doubt.retries?.get(check);
				if (again && appliedNothing(found))
					notRuns.set(proved, { because: "answered", again });
				throw proved;
			};
		},
		watch() {
			const stopOnline = onlineManager.subscribe((online) => {
				if (online) for (const doubt of doubts.values()) look(doubt);
			});
			const stopCallers = callers.subscribe(() => {
				for (const doubt of [...doubts.values()]) {
					if (currentCaller(doubt)) continue;
					delete doubt.retries;
					settle(doubt);
				}
			});
			return () => {
				stopOnline();
				stopCallers();
			};
		},
	};
}

const ANSWER: Omit<ReadAnswer, "status" | "fetchStatus" | "isEnabled"> = {
	isPlaceholderData: false,
	isRefetchError: false,
	error: null,
	data: undefined,
};

const SETTLED = {
	...ANSWER,
	fetchStatus: "idle",
	isEnabled: true,
} as const;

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

const answers = new WeakMap<object, ReadAnswer>();

function answerOf(
	state: MutationState<unknown, Error, Submitted, unknown>,
): ReadAnswer {
	const known = answers.get(state);
	if (known) return known;
	if (state.status === "error") drew(state.error);
	const answer: ReadAnswer =
		state.status === "idle"
			? IDLE
			: state.status === "pending"
				? COMING
				: state.status === "error"
					? { ...SETTLED, status: "error", error: state.error }
					: { ...SETTLED, status: "success", data: state.data };
	answers.set(state, answer);
	return answer;
}

/** A send read's answer now: idle until something was sent, coming while the send waits its turn or its answer. */
export function sendAnswer(read: Query<unknown>): ReadAnswer {
	const { current } = (read.options as SendOptions).slot;
	return current ? answerOf(current.state) : IDLE;
}
