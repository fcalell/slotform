import type { AuthCallbacks } from "@slotform/auth/runtime";

const callbacks: AuthCallbacks = {
	async sendOTP({ email, code, type }) {
		console.log(`[showcase] ${type} code for ${email}: ${code}`);
	},
};

export default callbacks;
