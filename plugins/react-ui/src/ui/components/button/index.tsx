import type { IconName } from "@slotform/ui-core/descriptors";
import type { ReactNode } from "react";
import { Icon } from "../icon/index.tsx";
import {
	type ButtonPlace,
	iconButton,
	Press,
	type Pressed,
	textButton,
} from "./press.tsx";

const LOOKS = {
	primary: "bg-act text-on-act not-aria-disabled:hover:opacity-90",
	secondary: "bg-surface text-ink not-aria-disabled:hover:bg-pressed",
	pressed: "bg-pressed text-ink",
	raised: "bg-page text-ink not-aria-disabled:hover:bg-pressed",
};

const SIZES = {
	row: "relative reach h-9 text-small",
	strip: "relative reach h-10 text-small",
	small: "h-11 text-small",
	medium: "h-11 text-body",
	large: "h-12 text-body",
};

export type ButtonProps = Pressed & {
	/** `large` stands at the foot of a pane, `small` beside others of its kind, `row` at the end of a row, and `strip` on the grey of a message field. */
	size?: keyof typeof SIZES;
	/** It is on. */
	pressed?: boolean;
	/** As wide as its words, in place of the full width of its place. */
	narrow?: boolean;
	/** Sends the form that it stands in. */
	submits?: boolean;
	/** It shows more below itself: an arrow stands after its words. */
	reveals?: boolean;
};

/** A button with words. `primary` is for the one act that a place is about. */
export function Button({
	size = "medium",
	narrow,
	submits,
	reveals,
	pressed,
	...act
}: ButtonProps) {
	const look = act.primary
		? "primary"
		: pressed || size === "row"
			? "pressed"
			: size === "strip"
				? "raised"
				: "secondary";
	return (
		<Press
			act={act}
			submits={submits}
			pressed={pressed}
			className={`inline-flex min-w-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold transition not-aria-disabled:active:scale-[0.98] ${LOOKS[look]} ${SIZES[size]} ${narrow ? "justify-self-start px-4" : "px-3"}`}
		>
			{act.icon && <Icon name={act.icon} />}
			{size === "small" ? (
				<span className="truncate">{act.label}</span>
			) : (
				act.label
			)}
			{reveals && <Icon name="ChevronDown" size="small" />}
		</Press>
	);
}

export type ButtonIconProps = Pressed & {
	icon: IconName;
	/** What it stands in: a pane, a message field, a line on grey, a thin strip, or a search field. */
	place?: ButtonPlace;
	/** What it opens is open. */
	open?: boolean;
	/** The icon is filled, such as the sign for pause. */
	solid?: boolean;
};

/** A button with an icon alone. Its label is its name and shows on hover. */
export function ButtonIcon({
	place = "pane",
	open,
	solid,
	...act
}: ButtonIconProps) {
	return (
		<Press
			act={act}
			named
			expanded={open}
			{...iconButton(act.icon, place, open, solid)}
		/>
	);
}

export type ButtonTextProps = Pressed & {
	/** It is on, or what it opens is open. */
	pressed?: boolean;
	/** It starts a line, in place of ending one. */
	first?: boolean;
};

/** A button that is words alone, at the end of a line. */
export function ButtonText({ pressed, first, ...act }: ButtonTextProps) {
	return (
		<Press act={act} pressed={pressed} {...textButton(act, pressed, first)} />
	);
}

/** The buttons under what a page says, such as "Try again" or "Show more", at the right end as the controls of a row are. */
export function ActionsInline({ children }: { children: ReactNode }) {
	return <div className="flex flex-wrap justify-end gap-2">{children}</div>;
}

/** The buttons at the foot of a pane: two of one width, or one on the right, with a status above them. Words too long for a half put each button on its own line. */
export function Actions({
	status,
	question,
	children,
}: {
	/** A few words above the buttons, such as how much is filled in. */
	status?: string;
	/** What the buttons answer. It is larger than a status. */
	question?: string;
	children: ReactNode;
}) {
	return (
		<div className="grid gap-3">
			{question && (
				<p className="text-pretty text-right text-body text-ink">{question}</p>
			)}
			{status && (
				<p
					role="status"
					className="text-pretty text-right text-ink-2 text-small tabular-nums"
				>
					{status}
				</p>
			)}
			<div className="flex flex-wrap gap-2 *:min-w-max *:flex-1 *:basis-[calc(50%-0.25rem)] *:px-2 *:only:ml-[calc(50%+0.25rem)] empty:hidden [&>.contents>*]:min-w-max [&>.contents>*]:flex-1 [&>.contents>*]:basis-[calc(50%-0.25rem)] [&>.contents>*]:px-2">
				{children}
			</div>
		</div>
	);
}

/** One small line that says what happened, with an act at its end. */
export function StatusLine({
	text,
	children,
}: {
	text: ReactNode;
	children?: ReactNode;
}) {
	return (
		<div className="flex min-h-11 items-center gap-3 text-ink-2 text-small @min-[900px]/app:min-h-9">
			<p role="status" className="min-w-0 flex-1 text-pretty">
				{text}
			</p>
			{children}
		</div>
	);
}
