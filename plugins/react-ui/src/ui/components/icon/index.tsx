import type { IconName } from "@slotform/ui-core/descriptors";
import { Icon as Glyph } from "lucide-react";
import type { ReactElement } from "react";
import { useGlyph } from "../../lib/glyph.ts";

export { loadIcons } from "../../lib/glyph.ts";

const TONES = {
	ink: "text-ink",
	done: "text-done",
	failed: "text-failed",
	live: "text-live",
};

const SIZES = {
	small: "size-4",
	medium: "size-4.5",
	large: "size-5",
	drop: "size-6",
};

const LINES = { thin: 1.75, strong: 2 };

export interface IconProps {
	/** A Lucide name. */
	name: IconName;
	/** The color of a state: finished, failed or running. Without it the icon takes the color of its text. */
	tone?: keyof typeof TONES;
	/** `medium` stands beside text. */
	size?: keyof typeof SIZES;
	/** `strong` for a mark that says something by itself, such as a check. */
	line?: keyof typeof LINES;
	/** The shape is filled, such as the sign for pause. */
	solid?: boolean;
}

/** One icon of the Lucide set. */
export function Icon({
	name,
	tone,
	size = "medium",
	line = "thin",
	solid,
}: IconProps) {
	const data = useGlyph(name);
	const look = `shrink-0 ${SIZES[size]} ${tone ? TONES[tone] : ""} ${solid ? "fill-current" : ""}`;
	if (!data) return <span aria-hidden className={look} />;
	return (
		<Glyph aria-hidden icon={data} className={look} strokeWidth={LINES[line]} />
	);
}

/** What stands where an icon stands: a Lucide name, or an element such as `Icon`, `Stone` or `Progress`. */
export type Leading = IconName | ReactElement;

export const leadingOf = (icon: Leading) =>
	typeof icon === "string" ? <Icon name={icon} /> : icon;
