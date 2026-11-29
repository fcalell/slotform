import { createContext, useCallback, useState } from "react";
import { pressStands } from "../reason.ts";
import { useTouched } from "./touched.ts";

export const ReasonHostContext = createContext<(() => void) | undefined>(
	undefined,
);

export function usePressed(
	blocked: string | undefined,
): [pressed: boolean, press: () => void] {
	const [under, setUnder] = useState<string>();
	const press = useCallback(() => setUnder(blocked), [blocked]);
	return [pressStands(blocked, under), press];
}

export function useReasonShown(blocked: string | undefined): {
	host: (() => void) | undefined;
	reason: string | undefined;
} {
	const { touched } = useTouched();
	const [pressed, press] = usePressed(blocked);
	return {
		host: blocked === undefined ? undefined : press,
		reason: pressed || touched ? blocked : undefined,
	};
}
