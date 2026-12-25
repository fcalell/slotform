import { cn } from "@slotform/ui-core/cn";
import { useWords } from "@slotform/ui-core/react/words";
import { STREAM_LATEST, THREAD_LATEST } from "@slotform/ui-core/roster/thread";
import { useEffect, useRef, useState } from "react";
import { Button } from "../button/index.tsx";

const LAYER =
	"absolute inset-0 flex flex-col items-center justify-end pointer-events-none [container-type:size] [font-size:calc(var(--spacing-control)+var(--spacing-gap)+var(--focus-ring)+var(--focus-ring-offset))]";
const HIT = "flex pointer-events-auto [@container_(height_<_1em)]:invisible";

/** The act back to the newest message, centred at the foot of the region it stands in while the reader is away from the end (`shown`). */
export function Latest(props: { shown: boolean; onBack: () => void }) {
	const { shown, onBack } = props;
	const words = useWords();
	const [mounted, setMounted] = useState(shown);
	if (shown && !mounted) setMounted(true);
	const box = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		if (shown || !mounted) return;
		let live = true;
		const going = (box.current?.getAnimations() ?? []).map(
			(one) => one.finished,
		);
		Promise.allSettled(going).then(() => live && setMounted(false));
		return () => {
			live = false;
		};
	}, [shown, mounted]);
	if (!mounted) return null;
	return (
		<div className={LAYER}>
			<span
				ref={box}
				data-leaving={shown ? undefined : ""}
				inert={!shown}
				className={cn("flex", STREAM_LATEST)}
			>
				<span className={cn(THREAD_LATEST, HIT)}>
					<Button
						act="secondary"
						icon="ArrowDown"
						label={words.latest}
						onAct={onBack}
					/>
				</span>
			</span>
		</div>
	);
}
