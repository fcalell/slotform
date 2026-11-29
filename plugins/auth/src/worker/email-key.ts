const DOT_FOLDING_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

export function emailKey(email: string): string {
	const lower = email.toLowerCase();
	const at = lower.lastIndexOf("@");
	if (at === -1) return lower;

	const domain = lower.slice(at + 1);
	let local = lower.slice(0, at);

	const plus = local.indexOf("+");
	if (plus !== -1) local = local.slice(0, plus);

	if (DOT_FOLDING_DOMAINS.has(domain)) local = local.replaceAll(".", "");

	return `${local}@${domain}`;
}
