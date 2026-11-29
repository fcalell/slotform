export const squash = (
	text: string | null | undefined,
	max = Number.POSITIVE_INFINITY,
): string => (text ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export function ariaName(element: Element): string {
	const label = element.getAttribute("aria-label");
	if (label) return squash(label);
	return squash(
		(element.getAttribute("aria-labelledby") ?? "")
			.split(/\s+/)
			.map((id) => document.getElementById(id)?.textContent ?? "")
			.join(" "),
	);
}
