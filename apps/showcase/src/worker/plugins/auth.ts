import type { AuthCallbacks } from "@slotform/auth/runtime";

const callbacks: AuthCallbacks = {
	async sendOTP({ email, code, type }) {
		console.log(`[showcase] ${type} code for ${email}: ${code}`);
	},
	async sendInvitation({ invitationId, email, organization }) {
		console.log(
			`[showcase] invitation ${invitationId} to ${email} for ${organization.name}`,
		);
	},
};

export default callbacks;
