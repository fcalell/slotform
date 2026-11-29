// biome-ignore lint/suspicious/noControlCharactersInRegex: that is the point.
const UNSAFE = /[\u0000-\u001f\u007f\\]/;

function schemeOf(pattern: string): string | undefined {
	const match = /^([a-z][a-z0-9+.-]*):\/\/\*?$/i.exec(pattern);
	return match ? `${match[1]?.toLowerCase()}:` : undefined;
}

function matchesOrigin(url: URL, pattern: string): boolean {
	const scheme = schemeOf(pattern);
	if (scheme) return url.protocol === scheme;
	if (url.protocol !== "http:" && url.protocol !== "https:") return false;
	if (!pattern.includes("*")) return url.origin === pattern.toLowerCase();
	const source = pattern
		.toLowerCase()
		.split("*")
		.map((part) => part.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
		.join("[^/@?#:]+");
	return new RegExp(`^${source}$`).test(url.origin);
}

export function isSafeCallbackURL(
	value: string,
	trustedOrigins: readonly string[],
): boolean {
	if (UNSAFE.test(value)) return false;
	if (value.startsWith("/")) return !value.startsWith("//");
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	if (url.username || url.password) return false;
	return trustedOrigins.some((pattern) => matchesOrigin(url, pattern));
}

const REDIRECT_FIELDS = [
	"callbackURL",
	"newUserCallbackURL",
	"errorCallbackURL",
] as const;

export type RedirectInput = Partial<
	Record<(typeof REDIRECT_FIELDS)[number], string | undefined>
>;

export function unsafeCallbackField(
	input: RedirectInput,
	trustedOrigins: readonly string[],
): (typeof REDIRECT_FIELDS)[number] | undefined {
	return REDIRECT_FIELDS.find((field) => {
		const value = input[field];
		return value !== undefined && !isSafeCallbackURL(value, trustedOrigins);
	});
}
