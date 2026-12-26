import { OutcomeError } from "@slotform/api/client";
import { ActionBar } from "@slotform/react-ui/components/old/action-bar";
import { Gate } from "@slotform/react-ui/components/old/gate";
import { sent } from "@slotform/ui-core/form";
import { BREAKPOINT_PX } from "@slotform/ui-core/tokens";
import type { StoryObj } from "@storybook/react-vite";
import { useEffect, useState } from "react";
import { expect, screen, waitFor, within } from "storybook/test";
import { api } from "../../app/lib/api.ts";
import { type Examples, LATER_MS } from "../example.ts";
import { heardOnce, hostOf, listen, OUTLASTS, tabTo } from "../host.ts";
import { never } from "../reads.ts";

type Answer =
	"refused" | "decision" | "applied" | "unknown" | "failed" | "lost";

const SUBMIT = api.forms.submit.mutation();

const INPUT = {
	workspaceId: "acme",
	title: "Rotate the deploy key",
	kind: "change" as const,
	seats: 1,
	urgent: false,
};

function answering(answers: Answer[]): typeof SUBMIT {
	let call = 0;
	return {
		...SUBMIT,
		options: {
			...SUBMIT.options,
			mutationFn: async () => {
				const answer = answers[call++];
				if (answer === undefined) return null;
				if (answer === "lost") throw new TypeError("Failed to fetch");
				if (answer === "refused")
					throw new OutcomeError({
						status: "refused",
						refusal: {
							reason: "invalid",
							message: "the request was closed by someone else",
							issues: [],
						},
					});
				if (answer === "decision")
					throw new OutcomeError({ status: answer, decision: null });
				throw new OutcomeError({ status: answer });
			},
		},
	};
}

function Sending(props: { answers: Answer[] }) {
	const [mutation] = useState(() => answering(props.answers));
	return (
		<ActionBar
			acts={[
				{ key: "discard", label: "Discard", onAct: () => {} },
				{
					key: "send",
					primary: true,
					label: "Send request",
					send: sent(mutation, INPUT),
				},
			]}
		/>
	);
}

function busyCount(buttons: HTMLElement[]): number {
	return buttons.filter((one) => one.getAttribute("aria-busy") === "true")
		.length;
}

type PlayContext = Parameters<NonNullable<StoryObj["play"]>>[0];

const said =
	(line: RegExp, retry: boolean) =>
	async ({ canvas, userEvent }: PlayContext) => {
		await userEvent.click(canvas.getByRole("button", { name: "Send request" }));
		await canvas.findByText(line);
		const offered = canvas.queryByRole("button", { name: "Try again" });
		if (!retry) {
			await expect(offered).toBeNull();
			return;
		}
		await expect(offered).not.toBeNull();
		if (offered) await userEvent.click(offered);
		await waitFor(() => expect(canvas.queryByText(line)).toBeNull());
	};

function Reordering() {
	const [flipped, setFlipped] = useState(false);
	const acts = [
		{ key: "later", label: "Later", onAct: () => {} },
		{ key: "save", primary: true as const, label: "Save", onAct: never },
	];
	return (
		<>
			<button type="button" onClick={() => setFlipped(!flipped)}>
				Reorder
			</button>
			<ActionBar acts={flipped ? [...acts].reverse() : acts} />
		</>
	);
}

function Withdrawn() {
	const [title, setTitle] = useState("Rotate the deploy key");
	return (
		<>
			<button type="button" onClick={() => setTitle("Revoke every key")}>
				Change terms
			</button>
			<ActionBar
				acts={[
					{
						key: "send",
						primary: true,
						label: "Send request",
						confirm: { title, sentence: `Send "${title}" to the owners.` },
						send: sent(answering([]), { ...INPUT, title }),
					},
				]}
			/>
		</>
	);
}

const THREE = ["d1", "d2", "d3"];

function RollingBack() {
	const [checking, setChecking] = useState(false);
	const [until] = useState(() => new Date(Date.now() + 90_000));
	useEffect(() => {
		const timer = setTimeout(() => setChecking(true), LATER_MS);
		return () => clearTimeout(timer);
	}, []);
	return (
		<ActionBar
			acts={[
				{
					key: "keep-this-deploy",
					primary: true,
					label: "Keep this deploy",
					onAct: () => {},
				},
			]}
			pending={{
				sentence: checking
					? "Checking production health"
					: "Rolling production back to a1f9c3e",
				until,
			}}
		/>
	);
}

function Swapped(props: { to: string }) {
	const [members, setMembers] = useState(THREE);
	const [moved, setMoved] = useState<string[]>([]);
	useEffect(() => {
		const timer = setTimeout(() => setMembers(["d1", "d2", "d4"]), LATER_MS);
		return () => clearTimeout(timer);
	}, []);
	return (
		<Gate
			title="Move deploys"
			description={`Moved: ${moved.join(", ") || "nothing"}.`}
		>
			<ActionBar
				chosen={{ count: members.length, of: 24, members, noun: "deploys" }}
				acts={[
					{
						key: "move",
						primary: true,
						label: "Move",
						subject: { to: props.to },
						confirm: {
							title: `Move ${members.length} deploys to ${props.to}?`,
							sentence: "They leave the list they stand in.",
						},
						onAct: () => setMoved(members),
					},
				]}
			/>
		</Gate>
	);
}

type Batch = { done: string[]; skipped: string[]; lost: string[] };

const PARTLY: Batch = { done: ["d1"], skipped: ["d2"], lost: ["d3"] };

const isBatch = (value: unknown): value is Batch =>
	typeof value === "object" && value !== null && "lost" in value;

const batchReport = (batch: unknown) =>
	isBatch(batch)
		? { applied: batch.done, untouched: batch.skipped, unknown: batch.lost }
		: undefined;

const PARTLY_LINE =
	"Done for d1. Left as they were: d2. May have changed, so check them before acting again: d3.";

function Partly() {
	return (
		<ActionBar
			chosen={{
				count: 3,
				of: 24,
				members: THREE,
				noun: "deploys",
				report: batchReport,
			}}
			acts={[
				{
					key: "archive",
					label: "Archive",
					onAct: () =>
						new Promise<Batch>((done) => setTimeout(() => done(PARTLY), 300)),
				},
				{
					key: "redeploy",
					primary: true,
					label: "Redeploy",
					done: "Redeployed.",
					onAct: () =>
						new Promise<Batch>((done) => setTimeout(() => done(PARTLY), 300)),
				},
			]}
		/>
	);
}

export const examples = {
	chosenPartly: {
		error: {
			render: () => <Partly />,
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByRole("button", { name: "Redeploy" }));
				await expect(await canvas.findByText(PARTLY_LINE)).toBeVisible();
				await expect(
					canvas.queryByRole("button", { name: "Try again" }),
				).toBeNull();
				await expect(screen.queryByText("Redeployed.")).toBeNull();
				await userEvent.click(canvas.getByRole("button", { name: "More" }));
				await userEvent.click(
					await screen.findByRole(
						innerWidth < BREAKPOINT_PX.tablet ? "button" : "menuitem",
						{ name: "Archive" },
					),
				);
				await expect(await canvas.findByText(PARTLY_LINE)).toBeVisible();
				await expect(
					canvas.queryByRole("button", { name: "Try again" }),
				).toBeNull();
			},
		},
	},
	save: {
		rest: () => (
			<ActionBar
				acts={[
					{ key: "discard", label: "Discard", onAct: () => {} },
					{
						key: "save-changes",
						primary: true,
						label: "Save changes",
						onAct: () => {},
					},
				]}
			/>
		),
		disabled: () => (
			<ActionBar
				acts={[
					{ key: "discard", label: "Discard", onAct: () => {} },
					{
						key: "save-changes",
						primary: true,
						label: "Save changes",
						blocked: "Nothing has changed yet.",
						onAct: () => {},
					},
				]}
			/>
		),
	},
	refused: {
		error: {
			render: () => (
				<ActionBar
					acts={[
						{ key: "discard", label: "Discard", onAct: () => {} },
						{
							key: "save-changes",
							primary: true,
							label: "Save changes",
							onAct: () => Promise.reject(new Error("The save was refused.")),
						},
					]}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				const listening = listen();
				await userEvent.click(
					canvas.getByRole("button", { name: "Save changes" }),
				);
				const line = await canvas.findByRole("alert");
				await heardOnce(listening, line.textContent ?? "");
				await expect(listening.heard()).toHaveLength(1);
				listening.stop();
			},
		},
	},
	rollingBack: {
		pending: {
			render: () => <RollingBack />,
			play: async () => {
				const listening = listen();
				await heardOnce(listening, "Checking production health");
				await expect(listening.heard()).toHaveLength(1);
				listening.stop();
			},
		},
	},
	chosenSwap: {
		active: {
			render: () => <Swapped to="staging" />,
			play: async ({ canvas, userEvent }) => {
				const listening = listen();
				const move = canvas.getByRole("button", { name: "Move" });
				await userEvent.click(move);
				const first = await screen.findByRole("alertdialog");
				await expect(first).toHaveAccessibleName("Move 3 deploys to staging?");
				await waitFor(
					() => expect(screen.queryByRole("alertdialog")).toBeNull(),
					OUTLASTS,
				);
				await expect(canvas.getByText("Moved: nothing.")).toBeVisible();
				await expect(
					listening.heard().filter((said) => said.includes("chosen")),
				).toEqual([]);
				listening.stop();
				await userEvent.click(move);
				const fresh = await screen.findByRole("alertdialog");
				await userEvent.click(
					within(fresh).getByRole("button", { name: "Move" }),
				);
				await expect(
					await canvas.findByText("Moved: d1, d2, d4."),
				).toBeVisible();
			},
		},
	},
	chosen: {
		rest: () => (
			<ActionBar
				chosen={{
					count: 3,
					of: 24,
					members: THREE,
					noun: "deploys",
					onAll: () => {},
				}}
				acts={[
					{ key: "cancel", label: "Cancel", onAct: () => {} },
					{
						key: "redeploy",
						primary: true,
						label: "Redeploy",
						onAct: () => {},
					},
				]}
			/>
		),
		disabled: () => (
			<ActionBar
				chosen={{
					count: 3,
					of: 24,
					members: THREE,
					noun: "deploys",
					onAll: () => {},
				}}
				acts={[
					{ key: "cancel", label: "Cancel", onAct: () => {} },
					{
						key: "redeploy",
						primary: true,
						label: "Redeploy",
						blocked: "A deploy that is still building cannot be redeployed.",
						onAct: () => {},
					},
				]}
			/>
		),
	},
	rollback: {
		rest: () => (
			<ActionBar
				acts={[
					{
						key: "keep-this-deploy",
						primary: true,
						label: "Keep this deploy",
						onAct: () => {},
					},
					{
						key: "roll-back",
						label: "Roll back",
						destructive: true,
						onAct: () => {},
					},
				]}
			/>
		),
		pending: () => (
			<ActionBar
				acts={[
					{
						key: "keep-this-deploy",
						primary: true,
						label: "Keep this deploy",
						onAct: () => {},
					},
					{
						key: "roll-back",
						label: "Roll back",
						destructive: true,
						onAct: () => {},
					},
				]}
				pending={{
					sentence: "Rolling production back to a1f9c3e",
					until: new Date(Date.now() + 90_000),
				}}
			/>
		),
	},
	outcomes: {
		error: {
			render: () => <Sending answers={["refused"]} />,
			play: said(/Closed by someone else\./i, false),
		},
		stale: {
			render: () => <Sending answers={["lost"]} />,
			play: said(/may have gone through/, false),
		},
		paused: {
			render: () => <Sending answers={["applied"]} />,
			play: said(/result couldn't be shown/, false),
		},
		more: {
			render: () => <Sending answers={["decision"]} />,
			play: said(/needs a decision/, false),
		},
		active: {
			render: () => <Sending answers={["failed"]} />,
			play: said(/didn't go through/, true),
		},
		rest: {
			render: () => (
				<ActionBar
					acts={[
						{
							key: "save",
							primary: true,
							label: "Save",
							onAct: () => Promise.reject(new Error("local")),
						},
					]}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByRole("button", { name: "Save" }));
				await canvas.findByText(/didn't go through/);
				await expect(
					canvas.queryByRole("button", { name: "Try again" }),
				).toBeNull();
			},
		},
	},
	crossing: {
		pending: {
			render: () => (
				<ActionBar
					acts={[
						{ key: "later", label: "Later", onAct: () => {} },
						{ key: "discard", label: "Discard", onAct: () => {} },
						{ key: "save", primary: true, label: "Save changes", onAct: never },
					]}
				/>
			),
			play: async ({ canvas, loaded }) => {
				const host = hostOf(loaded);
				const wide = innerWidth;
				const across = wide >= 768 ? 320 : 1920;
				const button = (name: string) => canvas.getByRole("button", { name });
				await tabTo(host, button("Later"));
				await host.key("Tab");
				await expect(button("Discard")).toHaveFocus();
				await host.key("Tab");
				await expect(button("Save changes")).toHaveFocus();
				await host.key("Enter");
				await waitFor(() =>
					expect(button("Save changes")).toHaveAttribute("aria-busy", "true"),
				);
				for (const width of [across, wide, across, wide]) {
					await host.width(width);
					await expect(button("Save changes")).toHaveFocus();
					await expect(button("Save changes")).toHaveAttribute(
						"aria-busy",
						"true",
					);
					await expect(busyCount(canvas.getAllByRole("button"))).toBe(1);
					const order = canvas
						.getAllByRole("button")
						.map((one) => one.textContent);
					await expect(order).toEqual(["Later", "Discard", "Save changes"]);
				}
				await host.key("Enter");
				await expect(busyCount(canvas.getAllByRole("button"))).toBe(1);
			},
		},
	},
	keyed: {
		pending: {
			render: () => <Reordering />,
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByRole("button", { name: "Save" }));
				await waitFor(() =>
					expect(canvas.getByRole("button", { name: "Save" })).toHaveAttribute(
						"aria-busy",
						"true",
					),
				);
				await userEvent.click(canvas.getByRole("button", { name: "Reorder" }));
				await expect(
					canvas.getByRole("button", { name: "Save" }),
				).toHaveAttribute("aria-busy", "true");
				await expect(
					canvas.getByRole("button", { name: "Later" }),
				).not.toHaveAttribute("aria-busy");
				const order = canvas
					.getAllByRole("button")
					.map((one) => one.textContent);
				await expect(order.indexOf("Save")).toBeLessThan(
					order.indexOf("Later"),
				);
			},
		},
		error: {
			render: () => <Withdrawn />,
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					canvas.getByRole("button", { name: "Send request" }),
				);
				await canvas.findByText(/confirmation that can't be shown here/);
			},
		},
	},
} satisfies Examples;
