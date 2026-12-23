import { mutation, query } from "virtual:slotform-operations";
import { z } from "@slotform/api/schema";

const ANSWER =
	"`acme-web` serves 412,000 requests this month, 41 % of the Team plan. Most come from `acme-web` itself; the rest from `acme-api`.";

const WORDS = ANSWER.split(/(?<= )/);
const FIRST = 900;
const PACE = 90;

const pause = (ms: number, signal: AbortSignal) =>
	new Promise<void>((resolve) => {
		const timer = setTimeout(resolve, ms);
		signal.addEventListener(
			"abort",
			() => {
				clearTimeout(timer);
				resolve();
			},
			{ once: true },
		);
	});

const turn = z.object({
	id: z.string(),
	author: z.enum(["you", "other", "system"]),
	body: z.string(),
	at: z.string(),
	deploy: z.string().optional(),
});

export const assistant = {
	history: query({ expose: { client: true }, reads: ["turns"] })
		.output(z.array(turn))
		.run(() => []),

	answer: query({ expose: { client: true }, stream: "resumable" })
		.input(z.object({ id: z.string() }))
		.output(z.string())
		.run(async function* ({ signal, after }) {
			for (const [at, word] of WORDS.entries()) {
				if (at < after) continue;
				await pause(at === 0 ? FIRST : PACE, signal);
				if (signal.aborted) return;
				yield word;
			}
		}),

	say: mutation({ expose: { client: true }, writes: ["turns"] })
		.input(turn.pick({ author: true, body: true, deploy: true }))
		.run(() => undefined),
};

export const tasks = {
	list: query({ expose: { client: true }, reads: ["tasks"] })
		.output(
			z.array(
				z.object({ id: z.string(), title: z.string(), meta: z.string() }),
			),
		)
		.run(() => []),
};
