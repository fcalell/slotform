import type { PluginConfig } from "@slotform/cli";

export type SessionUser = {
	id: string;
	name: string;
	email: string;
	emailVerified: boolean;
	image: string | null;
	createdAt: Date;
	updatedAt: Date;
	agent?: true;
};

type BaseSession = {
	id: string;
	userId: string;
	expiresAt: Date;
	ipAddress: string | null;
	userAgent: string | null;
	createdAt: Date;
	updatedAt: Date;
};

type OrgSessionFields<TOptions> = TOptions extends { organization: infer O }
	? O extends undefined | false
		? Record<never, never>
		: { activeOrganizationId: string | null }
	: Record<never, never>;

export type SessionOf<TOptions> = BaseSession & OrgSessionFields<TOptions>;

export type InferSession<TConfig extends { plugins: readonly PluginConfig[] }> =
	Extract<
		TConfig["plugins"][number],
		PluginConfig<"auth">
	> extends PluginConfig<"auth", unknown, infer TInput>
		? SessionOf<TInput>
		: never;
