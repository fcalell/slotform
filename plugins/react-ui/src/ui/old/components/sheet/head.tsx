import { Drawer } from "@base-ui/react/drawer";
import { cn } from "@slotform/ui-core/cn";
import { BACK_GLYPH } from "@slotform/ui-core/list-state";
import type { Frame } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { text } from "@slotform/ui-core/roster/shared";
import { SHEET_HEAD, SHEET_HEAD_ROW } from "@slotform/ui-core/roster/sheet";
import { use } from "react";
import { BusyMark, FrameLine } from "../../../lib/read.tsx";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Button } from "../button/index.tsx";
import { SheetLayerContext, useRaised } from "./layer.tsx";
import { type SheetTabs, SheetTabTrack } from "./tabs.tsx";

const HEAD = "flex flex-col";
const HEAD_ROW = "flex items-center";
const TITLE_BLOCK = "flex flex-col grow basis-0 min-w-0";
const TITLE_REGION = "flex items-center gap-gap min-w-0";
const TITLE = "min-w-0 truncate";
const HEAD_ROW_TALL = "py-gap";
const HEAD_ROW_RAISED = "min-h-0";

/** A `SheetLayer`'s head: the title that names the layer over its description, the back act and the close act; on touch the close act leads unless back holds its place, the description stands under the row. */
export function SheetHead({
	title,
	description,
	back,
	tabs,
	frame,
	centred,
	close = true,
	holds = false,
}: {
	title: string;
	description?: string;
	back?: () => void;
	/** The sheet's tab track, under the title. */
	tabs?: SheetTabs;
	/** The sheet's frame, whose busy mark stands after the title and whose line under the head. */
	frame?: Frame;
	/** A decision's head on the desktop: the row is one line tall. */
	centred?: boolean;
	/** The head draws its close act; a decision's acts dismiss it instead. */
	close?: boolean;
	/** An act runs: the close act is inert. */
	holds?: boolean;
}) {
	const raised = useRaised();
	const words = useWords();
	const titleId = use(SheetLayerContext);
	const closer = close ? (
		<Drawer.Close
			disabled={holds}
			render={<IconButtonBase icon="X" label={words.close} />}
		/>
	) : null;
	const lead = back ? (
		<Button glyph icon={BACK_GLYPH} label={words.back} onAct={back} />
	) : null;
	const start = raised ? (lead ?? closer) : lead;
	const end = raised ? null : closer;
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
		<div
			className={cn(
				SHEET_HEAD_ROW,
				HEAD_ROW,
				!centred && HEAD_ROW_TALL,
				raised && HEAD_ROW_RAISED,
			)}
		>
			{start}
			<div className={TITLE_BLOCK}>
				{titled}
				{raised ? null : said}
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
		<div className={cn(SHEET_HEAD, HEAD)}>
			{headRow}
			{raised ? said : null}
			{tabs ? <SheetTabTrack tabs={tabs} /> : null}
			{line}
		</div>
	);
}
