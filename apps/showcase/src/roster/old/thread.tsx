import {
	Composer,
	Thread,
	type ThreadReading,
} from "@slotform/react-ui/components/old/thread";
import type { State } from "@slotform/ui-core/roster";
import { useEffect, useState } from "react";
import { expect, waitFor } from "storybook/test";
import { type Examples, LATER_MS } from "../example.ts";
import { blockedLink, heardOnce, listen } from "../host.ts";
import { readIn } from "../reads.ts";

interface Line {
	id: string;
	author: "you" | "other";
	body: string;
}

const LINES: readonly Line[] = [
	{ id: "l1", author: "you", body: "Which deploy failed last night?" },
	{
		id: "l2",
		author: "other",
		body: "The api deploy at 02:14 failed its health check after the queue moved.",
	},
];

const NAME = { you: "You", other: "Assistant" } as const;

const MESSAGE = {
	key: (line: Line) => line.id,
	author: (line: Line) => line.author,
	name: (line: Line) => NAME[line.author],
	body: (line: Line) => line.body,
};

function Composing() {
	const [draft, setDraft] = useState("");
	const [sent, setSent] = useState<string[]>([]);
	return (
		<div>
			<output aria-label="Sent">{sent.length}</output>
			<div data-region="">
				<Thread
					items={LINES}
					message={MESSAGE}
					composer={{
						value: draft,
						onChange: setDraft,
						placeholder: "Ask about your deploys",
						onSend: () =>
							new Promise<void>((done) => {
								setSent((was) => [...was, draft]);
								setTimeout(done, 400);
							}),
					}}
				/>
			</div>
		</div>
	);
}

const REPLY: Line = {
	id: "l3",
	author: "other",
	body: "It rolled back to a1f9c3e at 02:16, and the queue is healthy again.",
};

function Replying() {
	const [lines, setLines] = useState<readonly Line[]>(LINES);
	useEffect(() => {
		const timer = setTimeout(() => setLines([...LINES, REPLY]), LATER_MS);
		return () => clearTimeout(timer);
	}, []);
	return <Thread items={lines} message={MESSAGE} />;
}

const LONG: readonly Line[] = Array.from({ length: 80 }, (_, at) => ({
	id: `r${at + 1}`,
	author: at % 2 === 0 ? "you" : "other",
	body: `Turn ${at + 1}: the queue moved ${at + 1} jobs and the deploy kept its slot.`,
}));

function Returning() {
	const [shown, setShown] = useState(true);
	const [reading, setReading] = useState<ThreadReading>("latest");
	return (
		<div className="flex h-96 flex-col">
			<button type="button" onClick={() => setShown((was) => !was)}>
				{shown ? "Leave" : "Return"}
			</button>
			{shown ? (
				<Thread
					items={LONG}
					message={MESSAGE}
					reading={reading}
					onReading={setReading}
				/>
			) : null}
		</div>
	);
}

const ARRIVING: Line = {
	id: "l3",
	author: "other",
	body: "It rolled back to **a1f9c3e** at 02:16, and the",
};

const conversation = (state: State) => {
	const streaming = state === "streaming";
	return (
		<Thread
			items={
				streaming
					? [...LINES, ARRIVING]
					: readIn("thread/conversation", state, LINES, [])
			}
			message={{
				...MESSAGE,
				streaming: (line) => streaming && line.id === ARRIVING.id,
			}}
			empty={{ sentence: "Ask about a deploy to begin." }}
			composer={{
				value: "",
				onChange: () => {},
				placeholder: "Ask about your deploys",
				onSend: () => {},
				...(state === "disabled" && { disabled: true }),
				...(streaming && { working: true, onStop: () => {} }),
			}}
		/>
	);
};

const frames = async (n: number) => {
	for (let i = 0; i < n; i++)
		await new Promise((done) => requestAnimationFrame(done));
};

const topOf = (log: HTMLElement, body: string) => {
	const turn = [...log.querySelectorAll("*")].find(
		(node) => node.children.length === 0 && node.textContent === body,
	);
	return turn
		? turn.getBoundingClientRect().top - log.getBoundingClientRect().top
		: undefined;
};

const composing = (field: HTMLElement, key: string) =>
	field.dispatchEvent(
		new KeyboardEvent("keydown", {
			key,
			ctrlKey: true,
			isComposing: true,
			keyCode: 229,
			bubbles: true,
			cancelable: true,
		}),
	);

export const examples = {
	conversation: {
		rest: () => conversation("rest"),
		loading: () => conversation("loading"),
		empty: () => conversation("empty"),
		error: () => conversation("error"),
		streaming: () => conversation("streaming"),
		disabled: () => conversation("disabled"),
	},
	returning: {
		active: {
			render: () => <Returning />,
			play: async ({ canvas, userEvent }) => {
				const body = LONG[29]?.body ?? "";
				const log = () => canvas.getByRole("log");
				await frames(4);
				const first = log();
				first.scrollTop = 0;
				await frames(2);
				for (let i = 0; i < 40 && topOf(first, body) === undefined; i++) {
					first.scrollTop += 120;
					await frames(2);
				}
				const was = topOf(first, body);
				expect(was).toBeDefined();
				await userEvent.click(canvas.getByRole("button", { name: "Leave" }));
				expect(canvas.queryByRole("log")).toBeNull();
				await userEvent.click(canvas.getByRole("button", { name: "Return" }));
				await waitFor(() => {
					const now = topOf(log(), body);
					expect(now).toBeDefined();
					expect(Math.abs((now ?? 0) - (was ?? 0))).toBeLessThanOrEqual(1);
				});
				expect(canvas.getByRole("button", { name: "Latest" })).toBeVisible();
				const end = log();
				end.scrollTop = end.scrollHeight;
				await frames(2);
				await userEvent.click(canvas.getByRole("button", { name: "Leave" }));
				await userEvent.click(canvas.getByRole("button", { name: "Return" }));
				await waitFor(() =>
					expect(topOf(log(), LONG[79]?.body ?? "")).toBeDefined(),
				);
			},
		},
	},
	replying: {
		active: {
			render: () => <Replying />,
			play: async () => {
				const listening = listen();
				await heardOnce(listening, REPLY.body);
				listening.stop();
			},
		},
	},
	"blocked-link": {
		rest: {
			render: () => (
				<Composer
					value=""
					onChange={() => {}}
					onSend={() => {}}
					placeholder="Ask anything"
					notice={{
						sentence: "This conversation runs on the older model.",
						act: {
							label: "Switch model",
							href: "/settings/model",
							blocked: "The model is set by your organization.",
						},
					}}
				/>
			),
			play: blockedLink("Switch model", /set by your organization/),
		},
	},
	composer: {
		rest: () => <Composing />,
		focus: {
			render: () => <Composing />,
			play: async ({ canvas, canvasElement, userEvent }) => {
				const field = canvas.getByRole("textbox", { name: "Message" });
				const sentCount = () => canvas.getByLabelText("Sent").textContent;
				await userEvent.click(field);
				await userEvent.keyboard("First line{Enter}second");
				expect(field).toHaveValue("First line\nsecond");
				expect(sentCount()).toBe("0");
				composing(field, "Enter");
				expect(sentCount()).toBe("0");
				const send = canvas.getByRole("button", { name: "Send" });
				expect(send).toHaveAttribute("aria-keyshortcuts");
				const region =
					canvasElement.querySelector<HTMLElement>("[data-region]");
				const text = field as HTMLTextAreaElement;
				text.setSelectionRange(5, 5);
				for (const width of ["300px", "", "300px", ""]) {
					if (region) region.style.width = width;
					await new Promise((done) => requestAnimationFrame(done));
					await new Promise((done) => requestAnimationFrame(done));
					expect(canvas.getByRole("textbox", { name: "Message" })).toBe(field);
					expect(document.activeElement).toBe(field);
					expect(text.selectionStart).toBe(5);
					expect(field).toHaveValue("First line\nsecond");
				}
				await userEvent.keyboard("{Control>}{Enter}{Enter}{/Control}");
				await waitFor(() => expect(sentCount()).toBe("1"));
				await new Promise((done) => setTimeout(done, 600));
				expect(sentCount()).toBe("1");
			},
		},
	},
} satisfies Examples;
