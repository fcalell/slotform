import { Banner } from "@slotform/react-ui/components/old/banner";
import { Gate } from "@slotform/react-ui/components/old/gate";
import { type Row, Section } from "@slotform/react-ui/components/old/section";
import { sent } from "@slotform/ui-core/form";
import { useEffect, useState } from "react";
import { expect, screen, waitFor } from "storybook/test";
import { api } from "../../app/lib/api.ts";
import { type Examples, LATER_MS } from "../example.ts";

const SUBMIT = api.forms.submit.mutation();

function Consent(props: { withdraws: boolean }) {
	const [scope, setScope] = useState("Acme");
	const [posted, setPosted] = useState<string[]>([]);
	const [mutation] = useState(() => ({
		...SUBMIT,
		options: {
			...SUBMIT.options,
			mutationFn: async (given: { input: { title: string } }) => {
				setPosted((before) => [...before, given.input.title]);
				return null;
			},
		},
	}));
	useEffect(() => {
		if (!props.withdraws) return;
		const timer = setTimeout(() => setScope("every workspace"), LATER_MS);
		return () => clearTimeout(timer);
	}, [props.withdraws]);
	return (
		<Gate
			title="Allow Deploy bot"
			description={`Deploy bot asks to deploy on ${scope}. Sent: ${posted.join(", ") || "nothing"}.`}
			acts={[
				{ key: "decline", label: "Decline", onAct: () => {} },
				{
					key: "allow",
					primary: true,
					label: "Allow",
					confirm: {
						title: "Allow Deploy bot?",
						sentence: `It deploys on ${scope} from now on.`,
					},
					send: sent(mutation, {
						workspaceId: "acme",
						title: scope,
						kind: "change" as const,
						seats: 1,
						urgent: false,
					}),
				},
			]}
		/>
	);
}

const SCOPES: Row[] = [
	{
		key: "projects",
		leading: { icon: "Folder" },
		title: "Read your projects",
		line: "Names, regions and the branch each one deploys from.",
	},
	{
		key: "deploys",
		leading: { icon: "Rocket" },
		title: "Start and roll back deploys",
		line: "On every project of the Acme workspace.",
	},
	{
		key: "logs",
		leading: { icon: "Logs" },
		title: "Read request and build logs",
	},
];

export const examples = {
	signIn: {
		rest: () => (
			<Gate
				title="Sign in"
				description={[
					"Your invitation went to ",
					{ strong: "ana@acme.app" },
					".",
				]}
				form={{
					act: api.auth.signIn.sendOtp.mutation(),
					values: { email: "ana@acme.app" },
					fields: { email: { label: "Email" } },
					submit: { label: "Continue" },
				}}
				acts={[
					{ key: "use-a-passkey", label: "Use a passkey", onAct: () => {} },
				]}
			/>
		),
	},
	consent: {
		rest: () => (
			<Gate
				title="Allow the Acme CLI to use your account?"
				description={[
					"Signed in as ",
					{ strong: "ana@acme.app" },
					". The CLI asks to:",
				]}
				acts={[
					{ key: "decline", label: "Decline", onAct: () => {} },
					{ key: "allow", primary: true, label: "Allow", onAct: () => {} },
				]}
			>
				<Section items={SCOPES} />
			</Gate>
		),
	},
	expired: {
		rest: () => (
			<Gate
				title="Check your email"
				description={["We sent a code to ", { strong: "ana@acme.app" }]}
				banner={
					<Banner
						tone="attention"
						sentence="This sign-in request has expired. Start again from your client."
					/>
				}
				form={{
					act: api.auth.signIn.verifyOtp.mutation(),
					given: { email: "ana@acme.app" },
					fields: { otp: { label: "Code", control: "code" } },
					submit: { label: "Verify" },
				}}
				acts={[
					{ key: "back", label: "Back", onAct: () => {} },
					{ key: "resend", label: "Resend", onAct: () => {} },
				]}
			/>
		),
	},
	onboarding: {
		rest: () => (
			<Gate
				title="Connect your repository"
				description="Acme deploys every push to its main branch."
				step={{ at: 2, of: 3 }}
				acts={[
					{ key: "back", label: "Back", onAct: () => {} },
					{
						key: "connect-github",
						primary: true,
						label: "Connect GitHub",
						onAct: () => {},
					},
				]}
			/>
		),
	},
	confirmation: {
		active: {
			render: () => <Consent withdraws={false} />,
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByRole("button", { name: "Allow" }));
				await screen.findByText("It deploys on Acme from now on.");
				const allow = screen
					.getAllByRole("button", { name: "Allow", hidden: true })
					.at(-1);
				if (allow) await userEvent.click(allow);
				await canvas.findByText(/Sent: Acme\./);
			},
		},
		error: {
			render: () => <Consent withdraws />,
			play: async ({ canvas, userEvent }) => {
				await userEvent.click(canvas.getByRole("button", { name: "Allow" }));
				await screen.findByText("It deploys on Acme from now on.");
				await canvas.findByText(/every workspace/, undefined, {
					timeout: 3000,
				});
				await waitFor(() =>
					expect(
						screen.queryByText("It deploys on Acme from now on."),
					).toBeNull(),
				);
				await expect(canvas.getByText(/Sent: nothing\./)).toBeTruthy();
			},
		},
	},
} satisfies Examples;
