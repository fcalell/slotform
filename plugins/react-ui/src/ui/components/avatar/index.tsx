import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import { AvatarBase } from "../../atoms/avatar/base.tsx";
import type { Closed } from "../../lib/closed.ts";

interface AvatarProps extends Closed {
	name: Datum<string>;
	src?: Datum<string | undefined>;
}

/** The image, else (none, or one that failed to load) the name's initials on the fill step its hash picks, so one name keeps one fill. */
export function Avatar({ name, src }: AvatarProps) {
	const [person, picture] = useSelections([name, src]);
	if (paints(person) || paints(picture)) return <AvatarBase name="" painted />;
	if (person.painted || picture.painted) return null;
	return <AvatarBase name={person.value} src={picture.value} />;
}
