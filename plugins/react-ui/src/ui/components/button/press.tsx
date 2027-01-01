import type { IconName, LinkAct } from "@slotform/ui-core/descriptors";
import type { ReactNode, Ref } from "react";
import { type Act, useOneAct } from "../../lib/act.ts";
import type { Intent } from "../../lib/links.ts";
import { Follow } from "../../lib/navigate.ts";
import { toast } from "../../lib/toast.ts";
import { Icon } from "../icon/index.tsx";

/** What a press does: an act that runs, or a link that goes. */
export type Pressed = Act | (LinkAct & Intent);

export interface PressProps {
	act: Pressed;
	beforePress?: () => void;
	/** The label is the name alone, and is shown on hover. */
	named?: boolean;
	pressed?: boolean;
	expanded?: boolean;
	submits?: boolean;
	className: string;
	ref?: Ref<HTMLButtonElement>;
	children: ReactNode;
}

const PENDING = "pointer-events-none opacity-35";
const BLOCKED = "opacity-35";

export function Press({
	act,
	beforePress,
	named,
	pressed,
	expanded,
	submits,
	className,
	ref,
	children,
}: PressProps) {
	const runs = "href" in act ? undefined : act;
	const acting = useOneAct("toast", runs);
	const pending = acting.pending !== undefined;
	const { label, blocked } = act;
	const say = {
		"aria-label": named ? label : undefined,
		"aria-description": blocked,
		title: blocked ?? (named ? label : undefined),
	};
	if ("href" in act && blocked === undefined)
		return (
			<Follow onFollow={act.onFollow}>
				<a {...say} href={act.href} className={className}>
					{children}
				</a>
			</Follow>
		);
	return (
		<button
			{...say}
			ref={ref}
			type={submits ? "submit" : "button"}
			aria-disabled={blocked !== undefined || pending || undefined}
			aria-busy={pending || undefined}
			aria-pressed={pressed}
			aria-expanded={expanded}
			onClick={(event) => {
				if (blocked !== undefined) {
					event.preventDefault();
					toast(blocked, { tone: "idle" });
				} else if (!submits && !pending) {
					beforePress?.();
					acting.press(true);
				}
			}}
			className={`${className} ${pending ? PENDING : blocked === undefined ? "" : BLOCKED}`}
		>
			{children}
		</button>
	);
}
const PLACES = {
	pane: "size-11 @min-[900px]/app:size-9 hover:bg-surface",
	field: "size-11 hover:bg-pressed",
	line: "size-11 hover:bg-pressed @min-[900px]/app:size-9",
	strip: "relative reach size-8 hover:bg-surface",
	search: "relative reach size-9 hover:bg-pressed",
};

const GLYPHS = {
	pane: "medium",
	field: "large",
	line: "medium",
	strip: "small",
	search: "small",
} as const;

const LINES = {
	pane: "thin",
	field: "thin",
	line: "thin",
	strip: "strong",
	search: "strong",
} as const;

export type ButtonPlace = keyof typeof PLACES;
export function iconButton(
	icon: IconName,
	place: ButtonPlace = "pane",
	open = false,
	solid?: boolean,
) {
	return {
		className: `inline-flex shrink-0 items-center justify-center rounded-xl transition hover:text-ink aria-expanded:bg-surface aria-expanded:text-ink ${PLACES[place]} ${open ? "bg-surface text-ink" : "text-ink-2"}`,
		children: (
			<Icon
				name={icon}
				size={GLYPHS[place]}
				line={LINES[place]}
				solid={solid}
			/>
		),
	};
}

export function textButton(
	act: Pick<Pressed, "icon" | "label">,
	pressed = false,
	first = false,
) {
	return {
		className: `flex h-11 shrink-0 items-center gap-2 rounded-xl px-3 font-semibold text-small transition-colors hover:bg-surface hover:text-ink @min-[900px]/app:h-9 ${first ? "-mx-3 justify-self-start" : "-mr-3"} ${pressed ? "bg-surface text-ink" : "text-ink-2"}`,
		children: (
			<>
				{act.icon && <Icon name={act.icon} />}
				<span className={act.icon ? "@max-[339px]/head:sr-only" : undefined}>
					{act.label}
				</span>
			</>
		),
	};
}
