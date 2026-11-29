import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@slotform/ui-core/cn";
import { BACK_GLYPH } from "@slotform/ui-core/list-state";
import type { Frame } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { text } from "@slotform/ui-core/roster/shared";
import { SHEET_HEAD, SHEET_HEAD_ROW } from "@slotform/ui-core/roster/sheet";
import { use } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { useFollow } from "../../lib/follow.ts";
import { useTouch } from "../../lib/media.ts";
import { BusyMark, FrameLine } from "../../lib/read.tsx";
import { Button } from "../button/index.tsx";
import { SheetLayerContext } from "./layer.tsx";

const HEAD = "flex flex-col touch-none";
const HEAD_ROW = "flex items-center";
const TITLE_BLOCK = "flex flex-col grow basis-0 min-w-0";
const TITLE_REGION = "flex items-center gap-gap min-w-0";
const TITLE = "min-w-0 truncate";
const HEAD_ROW_TALL = "py-gap touch:min-h-0";

/** A `SheetLayer`'s head: the title that names the layer over its description, the back act and the close act; on touch the close act leads unless back holds its place, the description stands under the row and a finger on the head pulls the sheet down. */
export function SheetHead({
	title,
	description,
	back,
	frame,
	centred,
	close = true,
	holds = false,
	asks = false,
	onClose,
}: {
	title: string;
	description?: string;
	back?: () => void;
	/** The sheet's frame, whose busy mark stands after the title and whose line under the head. */
	frame?: Frame;
	/** A decision's head on the desktop: the row is one line tall, and nothing pulls it. */
	centred?: boolean;
	/** The head draws its close act; a decision's acts dismiss it instead. */
	close?: boolean;
	/** An act runs: the close act is inert and the head does not follow a finger. */
	holds?: boolean;
	/** The sheet asks before it closes, so the head does not follow a finger. */
	asks?: boolean;
	/** Hears the sheet pulled away. */
	onClose: () => void;
}) {
	const touch = useTouch();
	const words = useWords();
	const { popup, titleId } = use(SheetLayerContext);
	const pull = useFollow({
		target: popup,
		axis: "y",
		away: 1,
		enabled: touch && !centred && !holds && !asks,
		onAway: onClose,
	});
	const closer = close ? (
		<Dialog.Close
			disabled={holds}
			render={<IconButtonBase icon="X" label={words.close} />}
		/>
	) : null;
	const lead = back ? (
		<Button glyph icon={BACK_GLYPH} label={words.back} onAct={back} />
	) : null;
	const start = touch ? (lead ?? closer) : lead;
	const end = touch ? null : closer;
	const titled = (
		<h2 id={titleId} className={TITLE_REGION}>
			<span className={cn(text({ role: "heading" }), TITLE)}>{title}</span>
			{frame ? <BusyMark frame={frame} /> : null}
		</h2>
	);
	const said = description ? (
		<p className={text({ role: "meta" })}>{description}</p>
	) : null;
	const line = frame ? <FrameLine frame={frame} /> : null;
	const headRow = (
		<div className={cn(SHEET_HEAD_ROW, HEAD_ROW, !centred && HEAD_ROW_TALL)}>
			{start}
			<div className={TITLE_BLOCK}>
				{titled}
				{touch ? null : said}
			</div>
			{end}
		</div>
	);
	if (centred)
		return (
			<>
				{headRow}
				{line}
			</>
		);
	return (
		<div
			onPointerDown={pull.onPointerDown}
			onPointerMove={pull.onPointerMove}
			onPointerUp={pull.onPointerUp}
			onPointerCancel={pull.onPointerCancel}
			className={cn(SHEET_HEAD, HEAD)}
		>
			{headRow}
			{touch ? said : null}
			{line}
		</div>
	);
}
