export type StartPhase =
	| "environment"
	| "load"
	| "bind"
	| "prerequisite"
	| "service";

/** A Node server that did not start: the phase and the subject that failed it (a listener, a prerequisite, a service), with everything it had acquired already released. */
export class NodeStartError extends Error {
	readonly phase: StartPhase;
	readonly subject: string;
	constructor(phase: StartPhase, subject: string, cause: unknown) {
		super(
			`${phase} ${subject}: ${cause instanceof Error ? cause.message : String(cause)}`,
			{ cause },
		);
		this.name = "NodeStartError";
		this.phase = phase;
		this.subject = subject;
	}
}

/** Releases one resource when the server stops; `left` is what remains of the stop's drain bound, in milliseconds, when it runs. */
export type Release = (left: number) => void | Promise<void>;

export interface Releases {
	defer(name: string, release: Release): void;
	releaseAll(left: () => number): Promise<unknown[]>;
}

export function createReleases(late: (failure: unknown) => void): Releases {
	const held: Array<{ name: string; release: Release }> = [];
	let released = false;
	return {
		defer(name, release) {
			if (!released) {
				held.push({ name, release });
				return;
			}
			Promise.resolve()
				.then(() => release(0))
				.catch((error: unknown) =>
					late(new Error(`${name}: ${String(error)}`)),
				);
		},
		async releaseAll(left) {
			released = true;
			const failures: unknown[] = [];
			while (held.length > 0) {
				const entry = held.pop();
				if (!entry) break;
				try {
					await entry.release(left());
				} catch (error) {
					failures.push(
						new Error(
							`${entry.name}: ${error instanceof Error ? error.message : String(error)}`,
							{ cause: error },
						),
					);
				}
			}
			return failures;
		},
	};
}

export interface Admission {
	readonly open: boolean;
	enter(): (() => void) | null;
	admit(): void;
	close(): void;
	drained(bound: number): Promise<boolean>;
}

export function createAdmission(): Admission {
	let open = false;
	let inFlight = 0;
	let idle: (() => void) | undefined;
	return {
		get open() {
			return open;
		},
		enter() {
			if (!open) return null;
			inFlight += 1;
			let left = false;
			return () => {
				if (left) return;
				left = true;
				inFlight -= 1;
				if (inFlight === 0) idle?.();
			};
		},
		admit() {
			open = true;
		},
		close() {
			open = false;
		},
		drained(bound) {
			if (inFlight === 0) return Promise.resolve(true);
			return new Promise<boolean>((resolve) => {
				const timer = setTimeout(() => {
					idle = undefined;
					resolve(false);
				}, bound);
				timer.unref();
				idle = () => {
					clearTimeout(timer);
					idle = undefined;
					resolve(true);
				};
			});
		},
	};
}
