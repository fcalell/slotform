import { cn } from "@slotform/ui-core/cn";
import { initials } from "@slotform/ui-core/format";
import {
	avatar,
	avatarLabel,
	avatarStep,
} from "@slotform/ui-core/roster/avatar";
import { useState } from "react";
import { PAINT_BOX } from "../../lib/paint.tsx";

const CIRCLE =
	"inline-flex items-center justify-center shrink-0 overflow-hidden";
const IMAGE = "shrink-0 object-cover";

/** The image, else (none, or one that failed to load) the name's initials on the fill step its hash picks, so one name keeps one fill. */
export function AvatarBase({
	name,
	src,
	painted,
}: {
	/** The accessible name and the source of the initials. */
	name: string;
	/** The image's URL; without it, or when it fails to load, the initials draw. */
	src?: string;
	/** The circle while its person is not here: its box filled, nothing drawn in it. */
	painted?: boolean;
}) {
	const [failed, setFailed] = useState<string>();
	const step = avatarStep(name);
	if (painted)
		return <span aria-hidden className={cn(avatar(), CIRCLE, PAINT_BOX)} />;
	if (src && src !== failed)
		return (
			<img
				src={src}
				alt={name}
				onError={() => setFailed(src)}
				className={cn(avatar(), IMAGE)}
			/>
		);
	return (
		<span role="img" aria-label={name} className={cn(avatar({ step }), CIRCLE)}>
			<span aria-hidden className={avatarLabel({ step })}>
				{initials(name)}
			</span>
		</span>
	);
}
