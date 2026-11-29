import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import { PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import {
	placeRow,
	placeRowGlyph,
	SHELL_RAIL_ENTRY,
	SHELL_RAIL_GLYPH,
} from "@slotform/ui-core/roster/shell";
import type { PointerEvent } from "react";
import { Named } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { follow } from "../../lib/navigate.ts";
import { GLYPH, LABEL, ROW_BOX, ROW_SELECTED_PRESS } from "./row.ts";

function look(current: boolean) {
	return cn(
		placeRow({ state: current ? "selected" : "rest" }),
		ROW_BOX,
		current ? ROW_SELECTED_PRESS : PRESS_WASH,
	);
}

function glyph(icon: IconName, inked: boolean) {
	return (
		<span
			className={cn(
				placeRowGlyph({ state: inked ? "selected" : "rest" }),
				GLYPH,
			)}
		>
			<Icon name={icon} />
		</span>
	);
}

function railFace(icon: IconName, label: string, inked: boolean) {
	return (
		<>
			<span className={SHELL_RAIL_GLYPH}>{glyph(icon, inked)}</span>
			<span
				className={cn(
					text({ role: "body" }),
					placeRowGlyph({ state: inked ? "selected" : "rest" }),
					LABEL,
				)}
			>
				{label}
			</span>
		</>
	);
}

export function RailEntry(props: {
	icon: IconName;
	label: string;
	current?: "page" | "true";
	shown?: boolean;
	href?: string;
	onPress?: () => void;
	onExpand?: (wait: boolean) => void;
	onLeave?: () => void;
	named?: boolean;
}) {
	const {
		icon,
		label,
		current,
		shown,
		href,
		onPress,
		onExpand,
		onLeave,
		named,
	} = props;
	const near = {
		"aria-label": label,
		"aria-current": current,
		onPointerEnter: (event: PointerEvent<HTMLElement>) => {
			if (event.pointerType !== "touch") onExpand?.(true);
		},
		onPointerLeave: () => onLeave?.(),
		onFocus: () => onExpand?.(false),
		className: cn(look(current !== undefined), SHELL_RAIL_ENTRY),
	};
	const face = railFace(icon, label, current !== undefined || shown === true);
	const entry =
		href === undefined ? (
			<button
				type="button"
				{...near}
				onClick={onPress ?? (() => onExpand?.(false))}
			>
				{face}
			</button>
		) : (
			<a href={href} {...near} onClick={follow}>
				{face}
			</a>
		);
	return named === undefined ? (
		entry
	) : (
		<Named label={label} off={!named}>
			{entry}
		</Named>
	);
}

export function GroupRow(props: {
	icon: IconName;
	label: string;
	current: boolean;
	onPress: () => void;
}) {
	return (
		<button
			type="button"
			aria-current={props.current ? "true" : undefined}
			onClick={props.onPress}
			className={cn(look(props.current), "w-full text-start")}
		>
			{glyph(props.icon, props.current)}
			<span
				className={cn(
					text({ role: "body" }),
					placeRowGlyph({ state: props.current ? "selected" : "rest" }),
					LABEL,
				)}
			>
				{props.label}
			</span>
			<span className={cn(placeRowGlyph(), GLYPH)}>
				<Icon name="ChevronRight" />
			</span>
		</button>
	);
}
