import { scrambled, tuned } from "@slotform/ui-core/paint";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { CodeWhole } from "./code.tsx";
import { reducedNow } from "./media.ts";
import { Painted } from "./paint.tsx";
import { Decoding } from "./scramble.tsx";
import { Roll } from "./swap.tsx";

/** A figure or id of a read, in both its forms: `Painted` while `painted`, then its `text`. */
export function Decoded(props: {
	role: "figure" | "id";
	painted?: boolean;
	at?: number;
	text?: string;
	of?: number;
	broken?: boolean;
}) {
	const { role, painted = false, at = 0, text, of, broken = false } = props;
	const [decoding, setDecoding] = useState(false);
	const since = useRef<number>(undefined);
	useLayoutEffect(() => {
		if (painted) {
			since.current = performance.now();
			return;
		}
		const waited =
			since.current !== undefined &&
			performance.now() - since.current >= tuned.waitDelay;
		since.current = undefined;
		if (waited && scrambled(role) && !reducedNow()) setDecoding(true);
	}, [painted, role]);
	const done = useCallback(() => setDecoding(false), []);
	if (painted) return <Painted role={role} at={at} />;
	if (text === undefined) return null;
	if (decoding) return <Decoding text={text} onDone={done} />;
	if (broken) return <CodeWhole code={text} />;
	return of === undefined ? text : <Roll text={text} of={of} />;
}
