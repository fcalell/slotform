import { outcomeOf, StreamBrokenError } from "@slotform/api/client";
import type { StreamChunk, StreamPosition } from "@slotform/api/operation";
import { onlineManager } from "@tanstack/react-query";

const TRIES = 4;
const FIRST_WAIT = 250;

type Open = (
	signal: AbortSignal,
	resume: StreamPosition | undefined,
) => Promise<AsyncIterable<StreamChunk>>;

function reachable(wait: number, signal: AbortSignal): Promise<void> {
	return new Promise((resolve) => {
		let stop = () => {};
		const end = () => {
			clearTimeout(timer);
			signal.removeEventListener("abort", end);
			stop();
			resolve();
		};
		const timer = setTimeout(() => {
			if (onlineManager.isOnline()) return end();
			stop = onlineManager.subscribe((online) => online && end());
		}, wait);
		signal.addEventListener("abort", end, { once: true });
		if (signal.aborted) end();
	});
}

/** An operation's stream read to its end, each chunk once and in order. A run that broke continues after the last chunk read where the operation can resume; otherwise, or where the server no longer holds the run, `again` drops what was read and it is read from its start. A break that new chunks do not follow, and every reading from the start, spends one of a few tries, after which the break is the stream's failure. */
export function wholeRun(open: Open, resumable: boolean) {
	return async function* (
		signal: AbortSignal,
		again: () => void,
	): AsyncGenerator<unknown, void, undefined> {
		let position: StreamPosition | undefined;
		let left = TRIES;
		let rebuilds = TRIES;
		let broken = false;
		while (!signal.aborted) {
			try {
				for await (const { run, at, chunk } of await open(signal, position)) {
					if (signal.aborted) return;
					position = { run, at };
					left = TRIES;
					yield chunk;
				}
				return;
			} catch (error) {
				if (signal.aborted) return;
				const breaks =
					error instanceof StreamBrokenError ||
					(broken && outcomeOf(error) === null);
				if (!breaks) throw error;
				broken = true;
				const lost =
					!resumable ||
					(error instanceof StreamBrokenError &&
						error.reason === "unresumable");
				if (lost && position) {
					position = undefined;
					again();
					rebuilds--;
				}
				left--;
				if (left === 0 || rebuilds === 0) throw error;
				await reachable(FIRST_WAIT * 2 ** (TRIES - 1 - left), signal);
			}
		}
	};
}
