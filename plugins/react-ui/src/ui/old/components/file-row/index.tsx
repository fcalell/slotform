import { cn } from "@slotform/ui-core/cn";
import type { FileItem } from "@slotform/ui-core/descriptors";
import {
	DIRECTORY_LEAD,
	glyph,
	pathCut,
	split,
} from "@slotform/ui-core/list-state";
import { DIFF_MARKS } from "@slotform/ui-core/roster/diff";
import { ROW_BOX, ROW_LEADING, row } from "@slotform/ui-core/roster/row";
import {
	FILE_COUNT_YIELD,
	FILE_COUNTS,
	FILE_PATH,
	fileCount,
	filePathPart,
} from "@slotform/ui-core/roster/section";
import {
	CHOSEN_PRESS_WASH,
	COVER_HIT,
	PRESS_WASH,
	YIELDS_FIRST,
} from "@slotform/ui-core/roster/shared";
import { isCurrent } from "@slotform/ui-core/route";
import { sameBy } from "@slotform/ui-core/same-by";
import { memo, type ReactNode } from "react";
import { follow, useRoute } from "../../../lib/navigate.ts";
import { Painted } from "../../../lib/paint.tsx";
import { Roll, Swap } from "../../../lib/swap.tsx";
import { ChipBase } from "../../atoms/chip/base.tsx";
import { IconBase } from "../../atoms/icon/index.tsx";

const LEADING = "flex shrink-0 items-center justify-center text-ink-meta";
const PATH = `${FILE_PATH} flex grow ${YIELDS_FIRST} overflow-hidden`;
const DIRECTORY = "shrink-10000 truncate";
const NAME = "flex min-w-0 shrink";
const STEM = "min-w-0 truncate";
const PART = "shrink-0";
const CHIP = "flex min-w-0 shrink";
const COUNTS = "contents";
const COUNT = "text-end wrap-normal";

interface FileRowInternal {
	painted?: boolean;
	at?: number;
}

function Path(props: { path: string }) {
	const [dir, name] = split(props.path);
	const { stem, tail, floor } = pathCut(name);
	const lead = `round(up, ${DIRECTORY_LEAD}ch, 1px)`;
	const space = `round(up, ${floor}ch, 1px)`;
	return (
		<span
			className={PATH}
			style={{ minWidth: dir ? `calc(${space} + ${lead})` : space }}
		>
			{dir ? (
				<span
					className={cn(filePathPart({ part: "directory" }), DIRECTORY)}
					style={{ minWidth: lead }}
				>
					{dir}
				</span>
			) : null}
			<span className={cn(filePathPart({ part: "name" }), NAME)}>
				<span className={STEM}>{stem}</span>
				<span className={PART}>{tail}</span>
			</span>
		</span>
	);
}

function Tally(props: {
	kind: "added" | "removed";
	count: number;
	painted: boolean;
	at: number;
}) {
	const { kind, count, painted, at } = props;
	let drawn: ReactNode = null;
	if (painted) drawn = <Painted role="figure" at={at} />;
	else if (count > 0)
		drawn = <Roll text={`${DIFF_MARKS[kind]}${count}`} of={count} />;
	return (
		<span className={cn(fileCount({ kind }), FILE_COUNT_YIELD, COUNT)}>
			{drawn}
		</span>
	);
}

function FileRowBase({
	path,
	added,
	removed,
	seen,
	chip: given,
	href,
	painted = false,
	at = 0,
}: Omit<FileItem, "key"> & FileRowInternal) {
	const chip = painted ? undefined : given;
	const route = useRoute();
	const current = !painted && href !== undefined && isCurrent(href, route);
	let hit = null;
	if (!painted && href !== undefined)
		hit = (
			// biome-ignore lint/a11y/useAnchorContent: the hit covers the row, named by its path
			<a
				href={href}
				onClick={follow}
				aria-label={path}
				aria-current={current ? "page" : undefined}
				className={COVER_HIT}
			/>
		);
	return (
		<div
			inert={painted || undefined}
			className={cn(
				row({ state: current ? "selected" : "rest" }),
				ROW_BOX,
				hit && (current ? CHOSEN_PRESS_WASH : PRESS_WASH),
			)}
		>
			{hit}
			<span className={cn(ROW_LEADING, LEADING)}>
				{painted ? (
					<IconBase name={glyph(seen)} stroke="line" painted />
				) : (
					<Swap id={glyph(seen)} scale>
						<IconBase name={glyph(seen)} stroke="line" />
					</Swap>
				)}
			</span>
			{painted ? (
				<span className={PATH}>
					<span className={cn(filePathPart({ part: "name" }), STEM)}>
						<Painted role="phrase" at={at} />
					</span>
				</span>
			) : (
				<Path path={path} />
			)}
			{chip ? (
				<span className={CHIP}>
					<ChipBase family={chip.family} label={chip.label} />
				</span>
			) : null}
			<span className={cn(FILE_COUNTS, COUNTS)}>
				<Tally kind="added" count={added} painted={painted} at={at} />
				<Tally kind="removed" count={removed} painted={painted} at={at + 1} />
			</span>
		</div>
	);
}

function FileRowItemBase(props: {
	item: FileItem;
	index?: number;
	painted: boolean;
}) {
	const { key: _key, ...file } = props.item;
	return <FileRowBase {...file} painted={props.painted} at={props.index} />;
}

export const FileRowItem = memo(FileRowItemBase, sameBy("item"));
