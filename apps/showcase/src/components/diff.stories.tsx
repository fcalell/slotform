import { Diff } from "@slotform/react-ui/components/diff";
import { lineHunks } from "@slotform/ui-core/line-diff";
import { Sheet } from "./sheet.tsx";

export default {
	title: "Components/Diff",
	parameters: { layout: "fullscreen" },
};

export const Usual = () => (
	<Sheet>
		<Diff
			hunks={[
				{
					header: "@@ -12,6 +12,9 @@ export async function send(hook: Hook) {",
					lines: [
						{
							kind: "context",
							text: "\tconst body = JSON.stringify(event);",
							before: 12,
							after: 12,
						},
						{
							kind: "removed",
							text: '\tconst answer = await fetch(hook.url, { method: "POST", body });',
							before: 13,
						},
						{
							kind: "added",
							text: '\tconst answer = await fetch(hook.url, { method: "POST", body, signal: AbortSignal.timeout(LIMIT_MS), headers: signed(body) });',
							after: 13,
						},
						{
							kind: "added",
							text: "\tif (answer.status === 410) return drop(hook);",
							after: 14,
						},
						{
							kind: "context",
							text: "\tif (answer.ok) return;",
							before: 14,
							after: 15,
						},
						{ kind: "context", text: "", before: 15, after: 16 },
						{
							kind: "context",
							text: "\t\tthrow new Error(answer.statusText);",
							before: 16,
							after: 17,
						},
					],
				},
				{
					lines: [
						{ kind: "removed", text: "const TRIES = 3;", before: 88 },
						{ kind: "added", text: "const TRIES = 5;", after: 92 },
					],
				},
			]}
		/>
	</Sheet>
);

export const Text = () => (
	<Sheet>
		<Diff
			prose
			hunks={lineHunks(
				"The heating is checked every autumn.\nThe filter is changed in October, and the pressure is read each month.\nThe number of the installer is on the boiler.\n",
				"The heating is checked every autumn.\nThe filter is changed in September, and the pressure is read each month, on the first Monday.\nThe number of the installer is on the boiler.\n",
			)}
		/>
	</Sheet>
);
