import type { KeyboardEvent } from "react";

const STEPS: Record<string, (at: number, last: number) => number> = {
	ArrowLeft: (at) => at - 1,
	ArrowRight: (at) => at + 1,
	Home: () => 0,
	End: (_, last) => last,
};

export function rove(event: KeyboardEvent<HTMLElement>): void {
	const step = STEPS[event.key];
	if (!step || event.altKey || event.ctrlKey || event.metaKey) return;
	const buttons = [...event.currentTarget.querySelectorAll("button")];
	const at = buttons.indexOf(event.target as HTMLButtonElement);
	const next = buttons[step(at, buttons.length - 1)];
	if (!next) return;
	event.preventDefault();
	next.focus();
}
