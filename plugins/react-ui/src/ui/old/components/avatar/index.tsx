import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import type { Closed } from "../../../lib/closed.ts";
import { AvatarBase } from "../../atoms/avatar/base.tsx";

interface AvatarProps extends Closed {
	/** The person's name: the accessible name, and the initials of its first two words without an image (a short phrase). A selection paints the circle until its read lands. */
	name: Datum<string>;
	/** The image's URL; without it, or when it fails to load, the circle draws the initials. A selection paints the circle like a `name` does. */
	src?: Datum<string | undefined>;
}

/** The image, else (none, or one that failed to load) the name's initials on the fill step its hash picks, so one name keeps one fill. */
export function Avatar({ name, src }: AvatarProps) {
	const [person, picture] = useSelections([name, src]);
	if (paints(person) || paints(picture)) return <AvatarBase name="" painted />;
	if (person.painted || picture.painted) return null;
	return <AvatarBase name={person.value} src={picture.value} />;
}
