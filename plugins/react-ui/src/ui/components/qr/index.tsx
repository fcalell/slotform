import { qrModules, qrTooLong } from "@slotform/ui-core/qr";
import { useMemo } from "react";

const QUIET = 4;

/** A code that a camera reads. It is black on white in both modes. */
export function Qr({
	text,
	label,
}: {
	/** What the code holds, such as an address. */
	text: string;
	label: string;
}) {
	const code = useMemo(() => {
		const made = qrModules(text);
		if (!made) throw new Error(qrTooLong(text));
		return made;
	}, [text]);
	const size = code.side - 2 * QUIET;
	return (
		<div className="mx-auto w-fit rounded-2xl bg-white p-5 text-black">
			<svg
				viewBox={`${QUIET} ${QUIET} ${size} ${size}`}
				role="img"
				aria-label={label}
				className="size-48"
				shapeRendering="crispEdges"
			>
				<path d={code.path} fill="currentColor" />
			</svg>
		</div>
	);
}
