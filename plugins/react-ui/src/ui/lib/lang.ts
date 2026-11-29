export function pageLang(): string | undefined {
	return typeof document === "undefined"
		? undefined
		: document.documentElement.lang || undefined;
}
