import { useMutation, useQuery } from "@slotform/query/tanstack-query";
import { Banner } from "@slotform/react-ui/components/old/banner";
import { Gate } from "@slotform/react-ui/components/old/gate";
import { toast } from "@slotform/react-ui/lib/toast";
import type { Runs } from "@slotform/ui-core/descriptors";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "../lib/api.ts";

export const Route = createFileRoute("/sign-in")({
	component: SignIn,
});

const EXPIRED =
	"This sign-in request has expired. Start again from your client.";

function SignIn() {
	const request = useQuery(api.account.request.query());
	const sendOtp = useMutation(api.auth.signIn.sendOtp.mutation());
	const [sentTo, setSentTo] = useState<string>();
	const invited = request.data?.email;
	const banner =
		request.status === "failed" ? (
			<Banner tone="attention" sentence={EXPIRED} />
		) : undefined;
	if (sentTo !== undefined) {
		return (
			<Gate
				title="Check your email"
				description={["We sent a code to ", { strong: sentTo }]}
				banner={banner}
				form={{
					act: api.auth.signIn.verifyOtp.mutation(),
					given: { email: sentTo },
					fields: { otp: { label: "Code", control: "code" } },
					submit: { label: "Verify" },
				}}
				acts={[
					{ key: "back", label: "Back", onAct: () => setSentTo(undefined) },
					{
						key: "resend",
						label: "Resend",
						onAct: () => sendOtp({ email: sentTo }),
					},
				]}
			/>
		);
	}
	let description: Runs | undefined;
	if (invited)
		description = ["Your invitation went to ", { strong: invited }, "."];
	return (
		<Gate
			title="Sign in"
			description={description}
			banner={banner}
			form={{
				act: api.auth.signIn.sendOtp.mutation(),
				values: invited ? { email: invited } : undefined,
				fields: { email: { label: "Email" } },
				submit: { label: "Continue" },
				onDone: (_sent, { email }) => setSentTo(email),
			}}
			acts={[
				{
					key: "use-a-passkey",
					label: "Use a passkey",
					onAct: () => toast("Passkeys are not set up in the showcase."),
				},
			]}
		/>
	);
}
