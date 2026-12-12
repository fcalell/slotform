export function isTabbable(element: HTMLElement): boolean {
	return (
		element.tabIndex >= 0 &&
		!("disabled" in element && element.disabled) &&
		element.closest('[hidden], [inert], [aria-hidden="true"]') === null &&
		element.checkVisibility()
	);
}

export function firstTabbable(
	root: HTMLElement | null,
	is: (element: HTMLElement) => boolean = () => true,
): HTMLElement | undefined {
	const all = root?.querySelectorAll<HTMLElement>("*") ?? [];
	return Array.from(all).find((each) => is(each) && isTabbable(each));
}
