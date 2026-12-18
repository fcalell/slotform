import { z } from "zod";
import { appSlug, buildBundleId } from "./names.ts";

export const IDENTITY_FILE = "app.json";

export interface AppIdentity {
	name: string;
	slug: string;
	scheme: string;
	bundleIdentifier: string;
	androidPackage: string;
}

const ownedSchema = z.object({
	expo: z
		.object({
			name: z.string().min(1).optional(),
			slug: z.string().min(1).optional(),
			scheme: z.string().min(1).optional(),
			ios: z
				.object({ bundleIdentifier: z.string().min(1).optional() })
				.optional(),
			android: z.object({ package: z.string().min(1).optional() }).optional(),
		})
		.optional(),
});

export function derivedIdentity(app: {
	name: string;
	domain: string;
}): AppIdentity {
	const slug = appSlug(app.name);
	const id = buildBundleId(app.domain, slug);
	return {
		name: app.name,
		slug,
		scheme: slug,
		bundleIdentifier: id,
		androidPackage: id,
	};
}

export async function appIdentity(ctx: {
	app: { name: string; domain: string };
	fileExists(path: string): Promise<boolean>;
	readFile(path: string): Promise<string>;
}): Promise<AppIdentity> {
	const derived = derivedIdentity(ctx.app);
	if (!(await ctx.fileExists(IDENTITY_FILE))) return derived;
	const parsed = ownedSchema.safeParse(
		JSON.parse(await ctx.readFile(IDENTITY_FILE)),
	);
	if (!parsed.success) {
		throw new Error(
			`${IDENTITY_FILE}: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`,
		);
	}
	const owned = parsed.data.expo ?? {};
	return {
		name: owned.name ?? derived.name,
		slug: owned.slug ?? derived.slug,
		scheme: owned.scheme ?? derived.scheme,
		bundleIdentifier: owned.ios?.bundleIdentifier ?? derived.bundleIdentifier,
		androidPackage: owned.android?.package ?? derived.androidPackage,
	};
}

export function identityScaffold(identity: AppIdentity): string {
	return `${JSON.stringify(
		{
			expo: {
				name: identity.name,
				slug: identity.slug,
				scheme: identity.scheme,
				version: "1.0.0",
				orientation: "portrait",
				userInterfaceStyle: "automatic",
				ios: {
					bundleIdentifier: identity.bundleIdentifier,
					supportsTablet: false,
				},
				android: { package: identity.androidPackage },
			},
		},
		null,
		"\t",
	)}\n`;
}
