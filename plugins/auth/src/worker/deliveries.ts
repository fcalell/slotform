import type { AuthCallbackPayloads } from "../types.ts";

export type DeliveryCallback = "sendOTP" | "sendMagicLink" | "sendInvitation";

type Delivery<K extends DeliveryCallback> = (
	payload: AuthCallbackPayloads[K],
) => void | Promise<void>;

export type Deliveries = { [K in DeliveryCallback]?: Delivery<K> };

interface DeliveryMethods {
	emailOtp?: boolean;
	magicLink?: boolean;
	organization?: unknown;
}

interface Requirement {
	callback: DeliveryCallback;
	option: keyof DeliveryMethods;
	methods: string;
}

const REQUIREMENTS: readonly Requirement[] = [
	{
		callback: "sendOTP",
		option: "emailOtp",
		methods: "email-code sign-in, email verification and recovery",
	},
	{
		callback: "sendMagicLink",
		option: "magicLink",
		methods: "magic-link sign-in",
	},
	{
		callback: "sendInvitation",
		option: "organization",
		methods: "organization invitations",
	},
];

function enabled(options: DeliveryMethods, option: keyof DeliveryMethods) {
	return option === "emailOtp"
		? options.emailOtp !== false
		: Boolean(options[option]);
}

export function missingDeliveries(
	options: DeliveryMethods,
	callbacks: Deliveries | undefined,
): string[] {
	return REQUIREMENTS.filter(
		(r) => enabled(options, r.option) && !callbacks?.[r.callback],
	).map(
		(r) =>
			`auth: \`${r.callback}\` is not implemented, and \`${r.option}\` (${r.methods}) delivers through it. Implement it in the auth callbacks file (\`auth.slots.callbackFile\`, \`src/worker/plugins/auth.ts\` by default), or turn \`${r.option}\` off.`,
	);
}

const CONSOLE: { [K in DeliveryCallback]: Delivery<K> } = {
	sendOTP: ({ email, code, type }) =>
		console.info(`[auth] ${type} code for ${email}: ${code}`),
	sendMagicLink: ({ email, url }) =>
		console.info(`[auth] magic link for ${email}: ${url}`),
	sendInvitation: ({ invitationId, email, organization }) =>
		console.info(
			`[auth] invitation ${invitationId} for ${email} to ${organization.name}`,
		),
};

export function delivery<K extends DeliveryCallback>(
	callback: K,
	callbacks: Deliveries | undefined,
	dev: boolean,
): Delivery<K> {
	const own = callbacks?.[callback] as Delivery<K> | undefined;
	if (own) return own;
	if (dev) return CONSOLE[callback] as Delivery<K>;
	throw new Error(
		`auth: \`${callback}\` is not implemented, and outside dev nothing delivers it.`,
	);
}
