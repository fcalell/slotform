import type { ExpoOptions } from "../types.ts";

function slugify(name: string, separator: "-" | "_"): string {
	return name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, separator)
		.replace(/^[-_]+|[-_]+$/g, "");
}

export function appSlug(name: string): string {
	return slugify(name, "-") || "app";
}

export function deepLinkScheme(ctx: {
	options: ExpoOptions;
	app: { name: string };
}): string {
	return ctx.options.scheme ?? appSlug(ctx.app.name);
}

export function versionGateDataset(appName: string): string {
	return `${slugify(appName, "_") || "stack_app"}_version_gate`;
}

function packageSegment(raw: string): string {
	const cleaned = raw.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
	if (cleaned.length === 0) return "app";
	return /^[0-9]/.test(cleaned) ? `a${cleaned}` : cleaned;
}

function reverseDomain(domain: string): string {
	const segments = domain
		.split(".")
		.map((s) => s.replace(/[^a-zA-Z0-9]/g, ""))
		.filter((s) => s.length > 0)
		.map(packageSegment);
	return segments.length > 0 ? segments.reverse().join(".") : "app";
}

export function buildBundleId(domain: string, slug: string): string {
	const prefix = reverseDomain(domain);
	const leaf = packageSegment(slug);
	const labels = prefix.split(".");
	if (labels[labels.length - 1] === leaf) return prefix;
	return `${prefix}.${leaf}`;
}
