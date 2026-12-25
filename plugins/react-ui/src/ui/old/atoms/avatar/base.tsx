import { Avatar } from "@base-ui/react/avatar";
import { cn } from "@slotform/ui-core/cn";
import { initials } from "@slotform/ui-core/format";
import {
	avatar,
	avatarLabel,
	avatarStep,
} from "@slotform/ui-core/roster/avatar";
import { PAINT_BOX } from "../../../lib/paint.tsx";

const CIRCLE =
	"inline-flex items-center justify-center shrink-0 overflow-hidden";
const IMAGE = "size-full object-cover";

/** The image once it loads, else (none, loading, or one that failed) the name's initials on the fill step its hash picks, so one name keeps one fill. */
export function AvatarBase({
	name,
	src,
	painted,
}: {
	/** The accessible name and the source of the initials. */
	name: string;
	/** The image's URL; without it, until it loads, or when it fails, the initials draw. */
	src?: string;
	/** The circle while its person is not here: its box filled, nothing drawn in it. */
	painted?: boolean;
}) {
	const step = avatarStep(name);
	if (painted)
		return <span aria-hidden className={cn(avatar(), CIRCLE, PAINT_BOX)} />;
	return (
		<Avatar.Root className={cn(avatar({ step }), CIRCLE)}>
			<Avatar.Image src={src} alt={name} className={IMAGE} />
			<Avatar.Fallback
				role="img"
				aria-label={name}
				className={avatarLabel({ step })}
			>
				{initials(name)}
			</Avatar.Fallback>
		</Avatar.Root>
	);
}
