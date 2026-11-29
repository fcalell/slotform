import { createContext, use, useEffect, useMemo, useState } from "react";
import { createLeave, type Leave } from "../leave.ts";

export interface Touched {
	touched: boolean;
	touch: () => void;
	leave: Leave;
}

export const TouchedContext = createContext<Touched>({
	touched: false,
	touch: () => {},
	leave: createLeave(),
});

export function useTouched(): Touched {
	return use(TouchedContext);
}

export function useTouchState() {
	const [touched, setTouched] = useState(false);
	const [leave] = useState(createLeave);
	const value = useMemo<Touched>(
		() => ({
			touched,
			touch: () => setTouched(true),
			leave,
		}),
		[touched, leave],
	);
	return [value, setTouched] as const;
}

export function useEditedByValue(touch: Touched, edited: boolean) {
	useEffect(() => touch.leave.edit(edited), [touch.leave, edited]);
}

export function usePageTurn(
	open: boolean,
	title: string,
	description: string | undefined,
	reset: () => void,
) {
	const page = `${title}\n${description ?? ""}`;
	const [shown, setShown] = useState({ open, page });
	if (shown.open !== open || shown.page !== page) {
		setShown({ open, page });
		if (open) reset();
	}
	return page;
}
