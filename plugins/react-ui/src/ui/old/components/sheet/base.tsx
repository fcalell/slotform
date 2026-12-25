import type { Drawer } from "@base-ui/react/drawer";
import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import { type Acting, ActTask } from "@slotform/ui-core/react/acts";
import { hasBody, submitOf, useFrame } from "@slotform/ui-core/react/read";
import { TouchedContext, useTouchState } from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import { isSelection } from "@slotform/ui-core/read";
import { SCROLL_Y } from "@slotform/ui-core/roster/shared";
import {
	SHEET_FOOT,
	SHEET_PARTS,
	SHEET_PARTS_END,
} from "@slotform/ui-core/roster/sheet";
import { type ReactNode, useEffect } from "react";
import { type Act, type BarAct, useAct } from "../../../lib/act.ts";
import {
	type FieldKeeper,
	keepField,
	keptField,
} from "../../../lib/kept-field.ts";
import { useLeaving } from "../../../lib/leave.ts";
import { busyOf, FrameBody, stillOf } from "../../../lib/read.tsx";
import { useScrolls } from "../../../lib/scrolls.ts";
import { Scroller, useScroller } from "../../../lib/window.tsx";
import { DIVIDER } from "../../atoms/section/card.tsx";
import { ActionBarBase } from "../action-bar/base.tsx";
import { SheetHead } from "./head.tsx";
import type { SheetProps } from "./index.tsx";
import { SheetLayer, useRaised } from "./layer.tsx";

const BODY = `flex flex-col grow min-h-0 overscroll-contain ${SCROLL_Y}`;
const PARTS = "flex flex-col";
const FOOT = "flex items-center rounded-b-sheet";
const FOOT_RAISED = "flex-col items-stretch rounded-b-none";
const END_ONLY = "justify-end";

/** A submit that runs nothing: the viewer says they have taken in what the sheet shows ("I saved them"), and the press closes the sheet. */
export interface Acknowledge {
	/** The acknowledgement's words (a short phrase; truncates). */
	label: string;
	/** Never set: an acknowledgement runs nothing. */
	onAct?: never;
	/** Never set: an acknowledgement sends nothing. */
	send?: never;
	/** Never set: an acknowledgement opens no sheet. */
	sheet?: never;
}

/** What completes a sheet: an act, whose `label` and `blocked` may be selections or the whole act one, or an acknowledgement that closes it. */
export type SheetSubmit = Offered<Act> | Acknowledge;

function acknowledges(submit: SheetSubmit): submit is Acknowledge {
	return (
		!isSelection(submit) &&
		submit.onAct === undefined &&
		submit.send === undefined &&
		submit.sheet === undefined
	);
}

const asSubmit = <A extends object>(act: A) => ({
	...act,
	key: "submit",
	primary: true as const,
});

/** The act a sheet's submit runs, its bar's primary: its own, or the sheet's close where it acknowledges. Outside the package's exports. */
export function submitAct(
	submit: SheetSubmit,
	close: () => void,
): Offered<BarAct> {
	if (isSelection(submit)) return submit.select(asSubmit);
	if (acknowledges(submit))
		return asSubmit({ label: submit.label, onAct: close });
	return asSubmit(submit);
}

interface SheetBaseProps
	extends Pick<
		SheetProps,
		| "open"
		| "onClose"
		| "title"
		| "description"
		| "back"
		| "tabs"
		| "submit"
		| "read"
		| "empty"
	> {
	onOpen?: () => void;
	acts?: BarAct[];
	centred?: boolean;
	task?: string;
	acting?: Acting<string>;
	touched?: ReturnType<typeof useTouchState>;
	keeper?: FieldKeeper;
	opener?: () => HTMLElement | null;
	handle?: Drawer.Handle<unknown>;
	children?: ReactNode;
	fields?: ReactNode;
	nested?: ReactNode;
}

/** A sheet over the scrim: where the viewport is narrow raised from the bottom edge, its submit alone in the foot after the body, a blocked submit's reason under it elsewhere a card centred across the page, its top a static inset under the viewport's top, capped at the viewport less the page inset, its body scrolling, with the submit after Cancel in the foot (alone where it acknowledges), or a decision centred. */
export function SheetBase({
	open,
	onClose,
	onOpen,
	title,
	description,
	back,
	tabs,
	submit: given,
	acts,
	centred: decision,
	handle,
	task = "",
	acting: holder,
	touched,
	keeper,
	opener,
	read,
	empty,
	children,
	fields,
	nested,
}: SheetBaseProps) {
	const raised = useRaised();
	const frame = useFrame(read);
	const words = useWords();
	const own = useAct<string>("line");
	const { waiting, ended } = submitOf(words, frame.shape);
	const acknowledging = given !== undefined && acknowledges(given);
	const offered = given && submitAct(given, onClose);
	const acting = holder ?? own;
	const footless = acts === undefined && offered === undefined;
	const body =
		hasBody(frame, children) || fields ? (
			<FrameBody frame={frame} fit="part" empty={empty}>
				{children ? (
					<div
						className={cn(
							SHEET_PARTS,
							PARTS,
							footless && !fields && SHEET_PARTS_END,
						)}
					>
						{children}
					</div>
				) : null}
				{fields}
			</FrameBody>
		) : null;
	const untouched = useTouchState();
	const [touchedValue, setTouched] = touched ?? untouched;
	const { leave } = touchedValue;
	const scroll = useScroller();
	useScrolls(scroll.node);
	useEffect(
		() => (keeper ? keepField(keeper, scroll.node) : undefined),
		[keeper, scroll.node],
	);
	const leaving = useLeaving(leave);
	const dismiss = decision ? onClose : () => leaving(onClose);
	const centred = decision === true && !raised;
	const head = (
		<SheetHead
			title={title}
			description={description}
			back={back}
			tabs={tabs}
			frame={frame}
			centred={centred}
			close={!acts}
			holds={acting.holds}
		/>
	);
	const bar =
		acts ??
		(offered &&
			(raised || acknowledging
				? [offered]
				: [{ key: "cancel", label: words.cancel, onAct: dismiss }, offered]));
	const actionBar = bar ? (
		<ActionBarBase
			acts={bar}
			acting={acting}
			painted={waiting}
			ended={acts ? undefined : ended}
		/>
	) : null;
	const footer = actionBar ? (
		<div className={cn(SHEET_FOOT, FOOT, raised && FOOT_RAISED, END_ONLY)}>
			{actionBar}
		</div>
	) : null;
	const content = centred ? (
		<>
			{head}
			{body}
			{actionBar}
		</>
	) : (
		<>
			{head}
			{body ? (
				<div
					ref={scroll.ref}
					data-task=""
					aria-busy={busyOf(frame)}
					data-still={stillOf(frame)}
					className={cn(BODY, DIVIDER)}
				>
					<Scroller value={scroll}>{body}</Scroller>
				</div>
			) : null}
			{footer}
		</>
	);
	return (
		<SheetLayer
			handle={handle}
			open={open}
			onOpen={onOpen}
			onClose={() => {
				if (!acting.holds) dismiss();
			}}
			place={decision ? "centred" : undefined}
			onChange={() => setTouched(true)}
			nested={nested}
			resume={keeper && ((popup) => keptField(keeper, popup))}
			opener={opener}
		>
			<ActTask value={task}>
				<TouchedContext value={touchedValue}>{content}</TouchedContext>
			</ActTask>
		</SheetLayer>
	);
}
