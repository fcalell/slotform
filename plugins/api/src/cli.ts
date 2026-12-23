import { createClient, outcomeOf } from "./client.ts";
import type { OperationDescriptor, Outcome, StreamChunk } from "./operation.ts";
import type { CallContext } from "./types.ts";
import { DISCOVERY } from "./wire.ts";

/** Where a command line reaches an app: its RPC endpoint and the headers that carry the caller's credential. */
export interface CommandTransport {
	url: string;
	headers?: Record<string, string>;
	fetch?: typeof globalThis.fetch;
}

/** One operation the caller may discover through the client adapter. */
export interface Discovered {
	name: string;
	descriptor: OperationDescriptor;
}

/** The exit status of each outcome, so a script tells them apart without parsing: done 0, failed 1, refused 2, decision 3, applied without its result 4, unknown 5. */
export const EXIT: Record<Outcome["status"], number> = {
	done: 0,
	failed: 1,
	refused: 2,
	decision: 3,
	applied: 4,
	unknown: 5,
};

/** The operations the caller may discover, with their descriptions. */
export async function discoverOperations(
	transport: CommandTransport,
): Promise<Discovered[]> {
	const response = await (transport.fetch ?? globalThis.fetch)(
		`${transport.url.replace(/\/+$/, "")}/${DISCOVERY}`,
		{ headers: transport.headers },
	);
	if (!response.ok) {
		throw new Error(
			response.status === 421
				? `the server at ${transport.url} answers only the app's own origins and its bound address: call one of those, or start it with HOST=127.0.0.1 to call it at 127.0.0.1`
				: `${transport.url} answered ${response.status} when asked for its operations`,
		);
	}
	return (await response.json()) as Discovered[];
}

/** Calls one operation by its dotted name as the caller the transport carries, through the same endpoint, validation and policy as the app's own client, and answers its outcome. With `submission`, a mutation is sent under that id, the one an earlier send whose reply was lost carried; without one it is its own submission. A stream's chunks are collected, in order, into its result. A name the caller cannot discover refuses as unknown. */
export async function callOperation(
	transport: CommandTransport,
	name: string,
	input: unknown,
	submission?: string,
): Promise<Outcome> {
	const discovered = await discoverOperations(transport);
	const found = discovered.find((entry) => entry.name === name);
	if (!found) {
		return {
			status: "refused",
			refusal: { reason: "unknown", message: "No such operation", issues: [] },
		};
	}
	const client = createClient<unknown>({
		schema: { [name]: found.descriptor },
		url: transport.url,
		headers: transport.headers,
		fetch: transport.fetch,
		credentials: "omit",
	});
	let call: unknown = client;
	for (const segment of name.split(".")) {
		call = (call as Record<string, unknown>)[segment];
	}
	let revision: string | undefined;
	try {
		const answer = await (
			call as (
				input: unknown,
				options: { context: CallContext },
			) => Promise<unknown>
		)(input, {
			context: {
				submission,
				revised: (left) => {
					revision = left;
				},
			},
		});
		if (!found.descriptor.stream) {
			return {
				status: "done",
				result: answer,
				...(revision === undefined ? {} : { revision }),
			};
		}
		const chunks: unknown[] = [];
		for await (const { chunk } of answer as AsyncIterable<StreamChunk>) {
			chunks.push(chunk);
		}
		return { status: "done", result: chunks };
	} catch (error) {
		return outcomeOf(error) ?? { status: "failed" };
	}
}
