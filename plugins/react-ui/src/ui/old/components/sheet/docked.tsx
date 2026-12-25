import { cn } from "@slotform/ui-core/cn";
import type { Mutation } from "@slotform/ui-core/form";
import { BACK_GLYPH } from "@slotform/ui-core/list-state";
import { ActTask } from "@slotform/ui-core/react/acts";
import { submitOf, useFrame } from "@slotform/ui-core/react/read";
import { TouchedContext } from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import { BLOCK_IN, SCROLL_Y, text } from "@slotform/ui-core/roster/shared";
import {
	DOCKED_FLOOR_ROWS,
	SHEET_DOCKED_BODY,
	SHEET_DOCKED_FLOOR,
	SHEET_DOCKED_FOOT,
	SHEET_DOCKED_HEAD,
	SHEET_HEAD_ROW,
} from "@slotform/ui-core/roster/sheet";
import { lineBox } from "@slotform/ui-core/roster/text";
import { dockedBodyMax } from "@slotform/ui-core/tokens";
import {
	type ReactNode,
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { FootRegionValue } from "../../../lib/container.ts";
import { keepField, resumeField } from "../../../lib/kept-field.ts";
import { useLeaving } from "../../../lib/leave.ts";
import { busyOf, FrameBody, FrameLine, stillOf } from "../../../lib/read.tsx";
import { useScrolls } from "../../../lib/scrolls.ts";
import { Scroller, useScroller } from "../../../lib/window.tsx";
import { DIVIDER } from "../../atoms/section/card.tsx";
import { ActionBarBase } from "../action-bar/base.tsx";
import { Button } from "../button/index.tsx";
import { submitAct } from "./base.tsx";
import { type SheetTask, useSheetTask } from "./form.tsx";
import type { SheetProps } from "./index.tsx";
import { SheetTabTrack } from "./tabs.tsx";

const ROOT = "flex flex-col w-full min-h-0";
const HEAD = "flex items-start shrink-0";
const HEAD_MAIN = "flex flex-col grow min-w-0";
const TABS = "flex shrink-0 min-w-0 pb-gap";
const FIRST_LINE = "flex shrink-0 items-center h-lh";
const TITLE = "min-w-0";
const BODY = `min-h-0 overscroll-contain ${SCROLL_Y}`;
const CONTENT = "flex flex-col";
const FOOT = "shrink-0";
const FOOT_ROW =
	"flex items-center justify-end page-max-tablet:flex-col page-max-tablet:items-stretch";
const COLUMN =
	"max-w-(--sheet-column,var(--spacing-measure)) page-max-tablet:max-w-none";

interface SheetDockedProps<P extends Mutation = Mutation>
	extends Pick<
		SheetProps<P>,
		| "open"
		| "onClose"
		| "title"
		| "description"
		| "back"
		| "tabs"
		| "submit"
		| "form"
		| "read"
		| "empty"
		| "subject"
	> {
	region: FootRegionValue;
	children?: ReactNode;
}

/** A `Sheet` a Thread or a Pane draws in its foot: no scrim, portal or dialog, the foot's raised cell its surface. */
export function SheetDocked<P extends Mutation>(props: SheetDockedProps<P>) {
	const task = useSheetTask<P, SheetDockedProps<P>>(props, [props.read], true);
	return (
		<DockedSheet
			{...task.shown}
			open={props.open}
			region={props.region}
			task={task}
		/>
	);
}

/** A docked `Sheet` over a task held above it, which a modal presentation of the same task can hand over to without losing its edits, run or field. Outside the package's exports. */
export function DockedSheet<P extends Mutation>({
	task,
	open,
	onClose,
	title,
	description,
	back,
	tabs,
	submit,
	read,
	empty,
	region,
	children,
}: SheetDockedProps<P> & { task: SheetTask }) {
	const frame = useFrame(read);
	const { acting, fields, keeper } = task;
	const words = useWords();
	const titleId = useId();
	const root = useRef<HTMLElement>(null);
	const scroll = useScroller();
	const body = scroll.node;
	const [pinned, setPinned] = useState({ parts: 0, floor: 0 });
	useScrolls(body);
	const [touchedValue] = task.touched;
	const { waiting, ended } = submitOf(words, frame.shape);
	const leaving = useLeaving(touchedValue.leave);
	useLayoutEffect(() => resumeField(keeper, root.current), [keeper]);
	useEffect(() => keepField(keeper, body), [keeper, body]);
	useLayoutEffect(() => {
		const sheet = root.current;
		if (!sheet || !body) return;
		const measure = () => {
			const parts = Math.round(
				sheet.getBoundingClientRect().height -
					body.getBoundingClientRect().height,
			);
			const floor =
				DOCKED_FLOOR_ROWS *
				Number.parseFloat(
					getComputedStyle(sheet).getPropertyValue("--spacing-row"),
				);
			setPinned((last) =>
				last.parts === parts && last.floor === floor ? last : { parts, floor },
			);
		};
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(sheet);
		resize.observe(body);
		return () => resize.disconnect();
	}, [body]);
	if (!open) return null;
	const maxHeight =
		region.height > 0
			? dockedBodyMax({
					region: region.height,
					pinned: region.chrome + pinned.parts,
					floor: pinned.floor,
					logFloor: region.logFloor,
				})
			: undefined;
	const bar = submit ? (
		<ActionBarBase
			acts={[submitAct(submit, onClose)]}
			acting={acting}
			painted={waiting}
			ended={ended}
			kept
		/>
	) : null;
	const close = () => {
		if (!acting.holds) leaving(onClose);
	};
	return (
		<ActTask value={task.key}>
			<TouchedContext value={touchedValue}>
				<section
					ref={root}
					aria-labelledby={titleId}
					onKeyDown={(event) => {
						if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
						event.stopPropagation();
						close();
					}}
					onChange={touchedValue.touch}
					className={cn(COLUMN, ROOT, BLOCK_IN)}
				>
					<div className={cn(SHEET_HEAD_ROW, HEAD)}>
						{back ? (
							<div className={cn(lineBox({ role: "heading" }), FIRST_LINE)}>
								<Button
									glyph
									icon={BACK_GLYPH}
									label={words.back}
									onAct={back}
								/>
							</div>
						) : null}
						<div className={cn(SHEET_DOCKED_HEAD, HEAD_MAIN)}>
							<h2 id={titleId} className={cn(text({ role: "heading" }), TITLE)}>
								{title}
							</h2>
							{description ? (
								<p className={text({ role: "meta" })}>{description}</p>
							) : null}
						</div>
						<div className={cn(lineBox({ role: "heading" }), FIRST_LINE)}>
							<Button glyph icon="X" label={words.close} onAct={close} />
						</div>
					</div>
					{tabs ? (
						<div className={TABS}>
							<SheetTabTrack tabs={tabs} />
						</div>
					) : null}
					<div
						key={task.key}
						aria-busy={busyOf(frame)}
						data-still={stillOf(frame)}
						ref={scroll.ref}
						data-task=""
						style={maxHeight === undefined ? undefined : { maxHeight }}
						className={BODY}
					>
						<div
							className={cn(
								CONTENT,
								DIVIDER,
								region.height > 0 && SHEET_DOCKED_FLOOR,
							)}
						>
							<Scroller value={scroll}>
								<FrameLine frame={frame} flow />
								<FrameBody frame={frame} fit="part" empty={empty}>
									{children ? (
										<div className={cn(SHEET_DOCKED_BODY, CONTENT)}>
											{children}
										</div>
									) : null}
									{fields}
								</FrameBody>
							</Scroller>
						</div>
					</div>
					{bar ? (
						<div className={cn(SHEET_DOCKED_FOOT, FOOT, FOOT_ROW)}>{bar}</div>
					) : null}
				</section>
			</TouchedContext>
		</ActTask>
	);
}
