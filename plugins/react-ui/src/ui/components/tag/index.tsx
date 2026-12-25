import type { IconName } from "@slotform/ui-core/descriptors";
import { Icon as Glyph } from "lucide-react";
import { useGlyph } from "../../lib/glyph.ts";
import { Tip } from "../tip/index.tsx";

const LOOKS = {
	filled: "bg-pressed",
	outlined:
		"shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--ink-3)_60%,transparent)]",
};

export interface TagProps {
	/** What it says. */
	name: string;
	/** Two kinds of tag that stand on one row look different. */
	look?: keyof typeof LOOKS;
	/** Before the name. A short tag has no room for it. */
	icon?: IconName;
	/** One or two letters in place of the name, with the name on hover. */
	short?: string;
	/** What the tip of a short tag says. Without it, the name. */
	tip?: string;
}

/** A small box with a name, which says where something belongs. */
export function Tag({
	name,
	look = "filled",
	icon,
	short,
	tip = name,
}: TagProps) {
	const box = (
		<span
			className={`inline-flex h-5 shrink-0 items-center justify-center gap-1 rounded-md font-medium text-ink-2 text-xs ${LOOKS[look]} ${short ? "min-w-5 px-1" : "px-1.5"}`}
		>
			{icon && !short && <TagIcon name={icon} />}
			<span aria-hidden={short !== undefined}>{short ?? name}</span>
			{short && <span className="sr-only">{name}</span>}
		</span>
	);
	return short ? <Tip text={tip}>{box}</Tip> : box;
}

function TagIcon({ name }: { name: IconName }) {
	const data = useGlyph(name);
	return data ? (
		<Glyph aria-hidden icon={data} className="size-3" strokeWidth={2} />
	) : (
		<span className="size-3" />
	);
}
