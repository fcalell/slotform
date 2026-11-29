import { createContext } from "react";

export const SubmitContext = createContext(false);

export const ActInert = createContext(false);

export function endSubmit(
	submits: boolean,
	event: { preventDefault: () => void },
): void {
	if (submits) event.preventDefault();
}
