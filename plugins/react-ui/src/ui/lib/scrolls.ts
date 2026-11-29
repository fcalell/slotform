import { useEffect } from "react";
import { isTabbable } from "./focus.ts";

function takesStop(
	box: { scrollHeight: number; clientHeight: number },
	tabbable: boolean,
): boolean {
	return box.scrollHeight > box.clientHeight && !tabbable;
}

function changesChildren(
	records: ReadonlyArray<{ type: string; target: unknown }>,
	node: unknown,
): boolean {
	return records.some(
		(record) => record.type === "childList" && record.target === node,
	);
}

const TABBABLE_ATTRIBUTES = [
	"tabindex",
	"disabled",
	"hidden",
	"inert",
	"aria-hidden",
	"href",
	"contenteditable",
];

/** Gives a scrolling region its tab stop (`takesStop`), measured as it resizes. */
export function useScrolls(node: HTMLElement | null): void {
	useEffect(() => {
		if (!node) return;
		const measure = () => {
			const stop = takesStop(
				node,
				Array.from(node.querySelectorAll<HTMLElement>("*")).some(isTabbable),
			);
			if (stop === node.hasAttribute("tabindex")) return;
			if (stop) node.tabIndex = 0;
			else node.removeAttribute("tabindex");
		};
		const resize = new ResizeObserver(measure);
		const watch = () => {
			resize.disconnect();
			resize.observe(node);
			for (const child of node.children) resize.observe(child);
			measure();
		};
		const content = new MutationObserver((records) => {
			if (changesChildren(records, node)) watch();
			else measure();
		});
		content.observe(node, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: TABBABLE_ATTRIBUTES,
		});
		watch();
		return () => {
			resize.disconnect();
			content.disconnect();
		};
	}, [node]);
}
