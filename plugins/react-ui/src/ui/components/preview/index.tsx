import { type ReactNode, useCallback, useRef, useState } from "react";
import { Button } from "../button/index.tsx";

const SHORT = 288;

/** A page shown inside another one, to look at and not to use. A long one is cut, with a button that shows the rest. */
export function Preview({
	label = "Show the whole page",
	whole = false,
	children,
}: {
	/** The words on the button that shows the rest. */
	label?: string;
	/** It is not cut. */
	whole?: boolean;
	children: ReactNode;
}) {
	const [asked, setAsked] = useState(whole);
	const [long, setLong] = useState(false);
	const watched = useRef<ResizeObserver>(undefined);
	const measure = useCallback((content: HTMLDivElement | null) => {
		watched.current?.disconnect();
		if (!content) return;
		watched.current = new ResizeObserver(() =>
			setLong(content.offsetHeight > SHORT),
		);
		watched.current.observe(content);
	}, []);
	const cut = long && !asked;
	return (
		<div className="relative overflow-hidden rounded-2xl border border-pressed">
			<div inert style={{ maxHeight: cut ? SHORT : undefined }}>
				<div ref={measure} className="grid grid-cols-1 gap-6 px-5 pt-4 pb-5">
					{children}
				</div>
			</div>
			{cut && (
				<div className="absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-60% from-page pt-14 pb-3">
					<Button label={label} reveals onAct={() => setAsked(true)} />
				</div>
			)}
		</div>
	);
}
