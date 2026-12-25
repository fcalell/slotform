import { Diff } from "@slotform/react-ui/components/old/diff";
import type { Hunk } from "@slotform/ui-core/descriptors";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const BEFORE = [
	"export async function sendWebhook(event: Event) {",
	"\tconst response = await fetch(event.url, {",
	'\t\tmethod: "POST",',
	"\t\tbody: JSON.stringify(event.payload),",
	"\t});",
	"\treturn response.ok;",
	"}",
].join("\n");

const AFTER = [
	"export async function sendWebhook(event: Event, queue: Queue) {",
	"\tawait queue.send({",
	"\t\turl: event.url,",
	"\t\tbody: JSON.stringify(event.payload),",
	"\t\tattempts: 0,",
	"\t});",
	"}",
].join("\n");

const DESCRIPTION_BEFORE =
	"Moves billing webhooks onto a queue.\nRetries for up to an hour.";
const DESCRIPTION_AFTER =
	"Moves billing webhooks onto the queue so a slow provider holds no request open.\nRetries back off for up to six hours.";

const HUNKS: Hunk[] = [
	{
		header: "@@ -12,6 +12,7 @@ export const plans",
		lines: [
			{ kind: "context", text: "\tteam: {", before: 12, after: 12 },
			{ kind: "removed", text: "\t\tseats: 10,", before: 13 },
			{ kind: "added", text: "\t\tseats: 25,", after: 13 },
			{ kind: "added", text: "\t\tauditLog: true,", after: 14 },
			{
				kind: "context",
				text: "\t\tbuildMinutes: 3000,",
				before: 14,
				after: 15,
			},
			{ kind: "context", text: "\t},", before: 15, after: 16 },
		],
	},
	{
		header: "@@ -40,4 +41,4 @@ export function priceOf",
		lines: [
			{
				kind: "context",
				text: "\tconst base = plan.monthly;",
				before: 40,
				after: 41,
			},
			{ kind: "removed", text: "\treturn base * seats;", before: 41 },
			{ kind: "added", text: "\treturn base * Math.max(seats, 1);", after: 42 },
			{ kind: "context", text: "}", before: 42, after: 43 },
		],
	},
];

export const examples = {
	changedFile: {
		rest: () => <Diff label="src/webhooks.ts" before={BEFORE} after={AFTER} />,
		loading: () => (
			<Diff
				label="src/webhooks.ts"
				before={readIn("diff/file-before", "loading", BEFORE, "")}
				after={readIn("diff/file-after", "loading", AFTER, "")}
			/>
		),
	},
	description: {
		rest: () => (
			<Diff
				label="Description"
				by="word"
				before={DESCRIPTION_BEFORE}
				after={DESCRIPTION_AFTER}
			/>
		),
	},
	hunks: {
		rest: () => <Diff label="src/plans.ts" hunks={HUNKS} />,
		loading: () => (
			<Diff
				label="src/plans.ts"
				hunks={readIn("diff/hunks", "loading", HUNKS, [])}
			/>
		),
		empty: () => (
			<Diff
				label="src/plans.ts"
				hunks={readIn("diff/hunks", "empty", HUNKS, [])}
			/>
		),
		error: () => (
			<Diff
				label="src/plans.ts"
				hunks={readIn("diff/hunks", "error", HUNKS, [])}
			/>
		),
	},
} satisfies Examples;
