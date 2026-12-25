import { Input } from "@slotform/react-ui/components/old/input";
import { useState } from "react";
import { expect } from "storybook/test";
import { type Examples, LATER_MS } from "../example.ts";
import { heardOnce, listen } from "../host.ts";
import { readIn } from "../reads.ts";

function SignInCode() {
	const [value, setValue] = useState("");
	return (
		<Input
			kind="code"
			label="Code"
			length={6}
			value={value}
			onChange={setValue}
			onComplete={() => new Promise((checked) => setTimeout(checked, LATER_MS))}
		/>
	);
}

export const examples = {
	code: {
		pending: {
			render: () => <SignInCode />,
			play: async ({ canvas, userEvent }) => {
				const listening = listen();
				await userEvent.click(canvas.getAllByRole("textbox")[0] as HTMLElement);
				await userEvent.keyboard("482913");
				await heardOnce(listening, "Checking the code");
				await expect(listening.heard()).toHaveLength(1);
				listening.stop();
			},
		},
	},
	email: {
		rest: () => (
			<Input
				kind="email"
				label="Alert address"
				description="Failed deploys are sent here."
				value="ana@northwind.dev"
				onChange={() => {}}
			/>
		),
		empty: () => (
			<Input
				kind="email"
				label="Alert address"
				description="Failed deploys are sent here."
				placeholder="you@company.com"
				value={readIn("input/email", "empty", "ana@northwind.dev", "")}
				onChange={() => {}}
			/>
		),
		error: () => (
			<Input
				kind="email"
				label="Alert address"
				value="ana@northwind"
				error="Give an address like ana@northwind.dev."
				onChange={() => {}}
			/>
		),
	},
	testAddress: {
		rest: () => (
			<Input
				kind="email"
				label="Alert address"
				value="ana@northwind.dev"
				act={{ icon: "Send", label: "Send a test alert", onAct: () => {} }}
				onChange={() => {}}
			/>
		),
		pending: {
			render: () => (
				<Input
					kind="email"
					label="Alert address"
					value="ana@northwind.dev"
					act={{
						icon: "Send",
						label: "Send a test alert",
						onAct: () => new Promise<never>(() => {}),
					}}
					onChange={() => {}}
				/>
			),
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(
					canvas.getByRole("button", { name: "Send a test alert" }),
				);
			},
		},
	},
	search: {
		rest: () => (
			<Input
				kind="search"
				label="Search deploys"
				placeholder="Search deploys"
				value="billing-api"
				onChange={() => {}}
			/>
		),
		empty: () => (
			<Input
				kind="search"
				label="Search deploys"
				placeholder="Search deploys"
				value={readIn("input/search", "empty", "billing-api", "")}
				onChange={() => {}}
			/>
		),
	},
	timeout: {
		rest: () => (
			<Input
				kind="number"
				label="Build timeout"
				unit="minutes"
				description="A build still running after this is stopped."
				value="15"
				onChange={() => {}}
			/>
		),
		error: () => (
			<Input
				kind="number"
				label="Build timeout"
				unit="minutes"
				value="90"
				error="Set a timeout of at most 60 minutes."
				onChange={() => {}}
			/>
		),
	},
} satisfies Examples;
