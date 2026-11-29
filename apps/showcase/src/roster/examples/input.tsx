import { Input } from "@slotform/react-ui/components/input";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

export const examples = {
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
