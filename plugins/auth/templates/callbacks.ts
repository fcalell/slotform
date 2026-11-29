import type { AuthCallbacks } from "@slotform/auth/runtime";

const isDev = (env: unknown) =>
	(env as { SLOTFORM_DEV?: string }).SLOTFORM_DEV === "1";

const callbacks: AuthCallbacks = {
	sendOTP({ email, code, env }) {
		if (!isDev(env))
			throw new Error(
				"sendOTP is not implemented: edit src/worker/plugins/auth.ts",
			);
		console.log(`OTP for ${email}: ${code}`);
	},
	sendInvitation({ invitationId, email, organization, env }) {
		if (!isDev(env))
			throw new Error(
				"sendInvitation is not implemented: edit src/worker/plugins/auth.ts",
			);
		console.log(
			`Invitation ${invitationId} for ${email} to ${organization.name}`,
		);
	},
};

export default callbacks;
