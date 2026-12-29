import {
	createTooltipController,
	Tooltip,
	TooltipContent,
	TooltipTrigger,
} from "@ui-sdk/react/tooltip";
import { type ReactNode, useCallback, useState } from "react";
import { usePanel } from "../../lib/portal.ts";

const CONTROL =
	"button, a[href], input, select, textarea, [tabindex], [contenteditable=true]";

function describe(control: HTMLElement, id: string) {
	const ids = () =>
		control.getAttribute("aria-describedby")?.match(/\S+/g) ?? [];
	control.setAttribute("aria-describedby", [...ids(), id].join(" "));
	return () => {
		const rest = ids().filter((one) => one !== id);
		if (rest.length) control.setAttribute("aria-describedby", rest.join(" "));
		else control.removeAttribute("aria-describedby");
	};
}

/** A few words that explain what it holds, shown on hover or keyboard focus. Its contents have a name of their own. */
export function Tip({ text, children }: { text: string; children: ReactNode }) {
	const { trigger, ref, container } = usePanel<HTMLSpanElement>();
	const [controller] = useState(createTooltipController);
	const bind = useCallback(
		(el: HTMLSpanElement | null) => {
			trigger.current = el;
			if (!el) return;
			const owner = el.parentElement?.closest<HTMLElement>(CONTROL);
			const controls = owner
				? [owner]
				: [...el.querySelectorAll<HTMLElement>(CONTROL)];
			const id = el.getAttribute("aria-describedby");
			const remove = id ? controls.map((control) => describe(control, id)) : [];
			if (!controls.length) el.tabIndex = 0;
			const show = () => {
				if (owner?.matches(":focus-visible")) controller.setOpen(true);
			};
			const hide = () => controller.close();
			owner?.addEventListener("focus", show);
			owner?.addEventListener("blur", hide);
			return () => {
				trigger.current = null;
				owner?.removeEventListener("focus", show);
				owner?.removeEventListener("blur", hide);
				for (const clear of remove) clear();
				if (!controls.length) el.removeAttribute("tabindex");
			};
		},
		[controller, trigger],
	);
	return (
		<Tooltip
			controller={controller}
			container={container}
			delay={0}
			type="description"
		>
			<TooltipTrigger render={<span ref={bind} />} className="inline-flex">
				{children}
			</TooltipTrigger>
			<TooltipContent
				ref={ref}
				side="top"
				align="center"
				sideOffset={6}
				className="pointer-events-none z-30 whitespace-nowrap rounded-lg bg-act px-2.5 py-1.5 font-medium text-on-act text-small"
			>
				{text}
			</TooltipContent>
		</Tooltip>
	);
}
