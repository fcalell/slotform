import { cn } from "@slotform/ui-core/cn";
import type {
	IconLinkAct,
	Option,
	OptionGroup,
	OptionPick,
} from "@slotform/ui-core/descriptors";
import { optionLeading } from "@slotform/ui-core/list-state";
import { useSelections } from "@slotform/ui-core/react/read";
import { type Datum, paints } from "@slotform/ui-core/read";
import { FIELD_PLACEHOLDER } from "@slotform/ui-core/roster/input";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import {
	placeRow,
	placeRowGlyph,
	SHELL_RAIL_ENTRY,
	SHELL_RAIL_GLYPH,
} from "@slotform/ui-core/roster/shell";
import { textStrong } from "@slotform/ui-core/roster/text";
import type { ReactNode } from "react";
import { AvatarBase } from "../../atoms/avatar/base.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import type { IconAct } from "../../lib/act.ts";
import { Painted } from "../../lib/paint.tsx";
import { Avatar } from "../avatar/index.tsx";
import { HeldPick } from "../picker/body.tsx";
import { GLYPH } from "./row.ts";

const END = "flex shrink-0 text-ink-mark";
const TRIGGER = "flex items-center w-full focus-visible:-outline-offset-2";
const NAME = "truncate grow text-left";

/** What the app is looking at and can switch to: an `OptionPick` whose `options` and `value` may be selections. */
export interface Switcher
	extends Omit<OptionPick, "options" | "value" | "act"> {
	options: Datum<readonly Option[] | readonly OptionGroup[]>;
	value?: Datum<string>;
	/** The act that makes a new option, ending the list under a hairline: an act that runs, a sheet it opens, or a link to where it is made. */
	act?: IconAct | IconLinkAct;
}

function flatten(
	options: readonly Option[] | readonly OptionGroup[],
): readonly Option[] {
	const entries: readonly (Option | OptionGroup)[] = options;
	return entries.flatMap((entry) =>
		"options" in entry ? entry.options : [entry],
	);
}

export function SwitcherPick(props: {
	switcher: Switcher;
	glyph?: ReactNode;
	onExpand?: (wait: boolean) => void;
}) {
	const { switcher, glyph, onExpand } = props;
	const rail = onExpand !== undefined;
	const [options, value] = useSelections([
		switcher.options,
		switcher.value,
	] as const);
	const pending = paints(options) || paints(value);
	const listed = options.painted ? undefined : flatten(options.value);
	const current = value.painted
		? undefined
		: listed?.find((option) => option.value === value.value);
	const name = current?.label;
	const hint = listed?.length === 0 ? switcher.placeholder : undefined;
	const lead = optionLeading(current);
	return (
		<HeldPick
			label={switcher.label}
			options={switcher.options}
			value={switcher.value}
			onChange={switcher.onChange}
			act={switcher.act}
			line="under"
			trigger={({ handed, open }) => (
				<button
					{...handed}
					onPointerEnter={(event) => {
						handed.onPointerEnter?.(event);
						if (event.pointerType !== "touch") onExpand?.(true);
					}}
					onFocus={(event) => {
						handed.onFocus?.(event);
						onExpand?.(false);
					}}
					type="button"
					inert={pending || undefined}
					aria-label={name ? `${switcher.label}, ${name}` : switcher.label}
					className={cn(
						placeRow({ state: open ? "active" : "rest" }),
						TRIGGER,
						rail && SHELL_RAIL_ENTRY,
						!open && !pending && PRESS_WASH,
					)}
				>
					<span
						aria-hidden
						className={cn(placeRowGlyph(), GLYPH, rail && SHELL_RAIL_GLYPH)}
					>
						{glyph ??
							(pending ? (
								<AvatarBase name="" painted />
							) : lead.icon ? (
								<Icon name={lead.icon} />
							) : name ? (
								<Avatar name={name} src={lead.avatar?.src} />
							) : null)}
					</span>
					<span
						className={cn(
							text({ role: "body" }),
							hint === undefined
								? textStrong({ role: "body" })
								: FIELD_PLACEHOLDER,
							NAME,
						)}
					>
						{pending ? <Painted role="name" /> : (name ?? hint)}
					</span>
					<span className={END}>
						<Icon name="ChevronsUpDown" />
					</span>
				</button>
			)}
		/>
	);
}
