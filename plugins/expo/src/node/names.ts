export function appSlug(name: string): string {
	const slug = name
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-+|-+$/g, "");
	return slug || "app";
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
