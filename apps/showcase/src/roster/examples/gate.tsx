import { Banner } from "@slotform/react-ui/components/banner";
import { Gate } from "@slotform/react-ui/components/gate";
import { type Row, Section } from "@slotform/react-ui/components/section";
import { api } from "../../app/lib/api.ts";
import type { Examples } from "../example.ts";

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
					fields: { code: { label: "Code", control: "code" } },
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
} satisfies Examples;
