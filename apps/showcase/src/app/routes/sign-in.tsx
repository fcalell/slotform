import { useMutation } from "@slotform/query/tanstack-query";
import { Actions, Button } from "@slotform/react-ui/components/button";
import { OneTimeCode } from "@slotform/react-ui/components/field";
import { TextSetting } from "@slotform/react-ui/components/form";
import { Pane } from "@slotform/react-ui/components/pane";
import { Form, Setting } from "@slotform/react-ui/components/setting";
import { Gate } from "@slotform/react-ui/components/shell";
import { useOneAct } from "@slotform/react-ui/lib/act";
import { navigate } from "@slotform/react-ui/lib/navigate";
import { createFileRoute } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";
import { Mark } from "../components/mark.tsx";
import { api } from "../lib/api.ts";

export const Route = createFileRoute("/sign-in")({
	component: SignIn,
});

const CODE_LENGTH = 6;

function Step({
	title,
	subtitle,
	label,
	blocked,
	before,
	onNext,
	children,
}: {
	title: string;
	subtitle: string;
	label: string;
	blocked: string | undefined;
	before?: ReactNode;
	onNext: () => Promise<unknown>;
	children: ReactNode;
}) {
	const next = useOneAct("toast", { label, onAct: onNext });
	return (
		<form
			className="h-full"
			onSubmit={(event) => {
				event.preventDefault();
				if (blocked === undefined && next.pending === undefined)
					next.press(true);
			}}
		>
			<Pane
				brand={<Mark />}
				title={title}
				subtitle={subtitle}
				foot={
					<Actions>
						{before}
						<Button
							size="large"
							primary
							submits
							label={label}
							blocked={blocked}
							onAct={onNext}
						/>
					</Actions>
				}
			>
				<Form>{children}</Form>
			</Pane>
		</form>
	);
}

function SignIn() {
	const sendCode = useMutation(api.auth.signIn.sendOtp.mutation());
	const verify = useMutation(api.auth.signIn.verifyOtp.mutation());
	const [email, setEmail] = useState("");
	const [code, setCode] = useState("");
	const [sent, setSent] = useState(false);
	return (
		<Gate>
			{sent ? (
				<Step
					title="Check your email"
					subtitle={`The code went to ${email}.`}
					label="Sign in"
					blocked={
						code.length === CODE_LENGTH
							? undefined
							: "Write the whole code first."
					}
					before={
						<Button
							size="large"
							label="Use another email"
							onAct={() => {
								setCode("");
								setSent(false);
							}}
						/>
					}
					onNext={async () => {
						await verify({ email, otp: code });
						await navigate("/home");
					}}
				>
					<Setting label="Code">
						<OneTimeCode
							label="Code"
							length={CODE_LENGTH}
							value={code}
							onChange={setCode}
						/>
					</Setting>
				</Step>
			) : (
				<Step
					title="Sign in"
					subtitle="You get a code by email."
					label="Send the code"
					blocked={email === "" ? "Write your email first." : undefined}
					onNext={async () => {
						await sendCode({ email });
						setSent(true);
					}}
				>
					<TextSetting
						label="Email"
						placeholder="name@example.com"
						value={email}
						onChange={setEmail}
					/>
				</Step>
			)}
		</Gate>
	);
}
