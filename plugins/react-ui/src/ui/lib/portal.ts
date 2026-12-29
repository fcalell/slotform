import { createContext, type RefObject, use, useCallback, useRef } from "react";

export const PortalContainer = createContext<HTMLElement | null | undefined>(
	undefined,
);

export interface Panel {
	trigger: RefObject<HTMLElement | null>;
	parent: RefObject<HTMLElement | null> | null;
	anchor?: () => { y: number; height: number } | undefined;
}

export const Measure = createContext<
	((el: HTMLElement, panel: Panel) => () => void) | null
>(null);
export const Parent = createContext<Panel["parent"]>(null);

export function usePanel<T extends HTMLElement = HTMLButtonElement>(
	anchor?: (trigger: T) => { y: number; height: number } | undefined,
) {
	const container = use(PortalContainer);
	const observe = use(Measure);
	const parent = use(Parent);
	const trigger = useRef<T>(null);
	const panel = useRef<HTMLElement>(null);
	const ref = useCallback(
		(el: HTMLElement | null) => {
			panel.current = el;
			if (!el || !observe) return;
			const remove = observe(el, {
				trigger,
				parent,
				anchor: anchor
					? () => (trigger.current ? anchor(trigger.current) : undefined)
					: undefined,
			});
			return () => {
				panel.current = null;
				remove();
			};
		},
		[observe, parent, anchor],
	);
	return { container, trigger, panel, ref };
}
