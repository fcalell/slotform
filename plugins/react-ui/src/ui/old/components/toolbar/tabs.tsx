import type { LinkSegment } from "@slotform/ui-core/descriptors";
import { linkAt } from "@slotform/ui-core/pick";
import { follow, useRoute } from "../../../lib/navigate.ts";
import {
	SegmentLabel,
	segmentLook,
	TRACK,
	useReveal,
} from "../picker-segments/index.tsx";

/** A toolbar's tabs: anchors, the one the location selects marked as the current page, a plain press opening its href in place and any other press the browser's. */
export function LinkSegments({ options }: { options: readonly LinkSegment[] }) {
	const chosen = linkAt(options, useRoute());
	const track = useReveal(chosen?.href ?? "");
	return (
		<div ref={track} className={TRACK}>
			{options.map((option) => {
				const current = option === chosen;
				return (
					<a
						key={option.href}
						href={option.href}
						onClick={follow}
						aria-current={current ? "page" : undefined}
						className={segmentLook(current)}
					>
						<SegmentLabel chosen={current} label={option.label} />
					</a>
				);
			})}
		</div>
	);
}
