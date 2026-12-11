import { cn } from "@slotform/ui-core/cn";
import type { Drop, PlaceSpec } from "@slotform/ui-core/descriptors";
import { accepts } from "@slotform/ui-core/drag";
import { treeMove, treeRows, treeStop } from "@slotform/ui-core/list-state";
import { useWords } from "@slotform/ui-core/react/words";
import { DROP_ON, PRESS_WASH, text } from "@slotform/ui-core/roster/shared";
import { PLACE_NEST, placeRow } from "@slotform/ui-core/roster/shell";
import { placesFolded } from "@slotform/ui-core/route";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { Icon } from "../../atoms/icon/index.tsx";
import { useDrop, useHold, useListedDrops } from "../../lib/drag.ts";
import { useFolds } from "../../lib/folds.ts";
import { follow, isPage } from "../../lib/navigate.ts";
import type { VarStyle } from "../../lib/style.ts";
import {
	NAV_ROW_BOX,
	PLACE_COUNT,
	placeGlyph,
	placeLabel,
	ROW_SELECTED_PRESS,
} from "./row.ts";

const TREE = "flex flex-col";
const ROW = "relative";
const HIT =
	"flex items-center gap-gap grow min-w-0 after:absolute after:inset-0";
const OVER_HIT = "relative flex";

const childrenOf = (spec: PlaceSpec) => spec.children;
const keyOf = (spec: PlaceSpec) => spec.route;

const PATH = " › ";
function walk(
	specs: readonly PlaceSpec[],
	above: string,
	out: Map<string, string>,
	listed: { drop: Drop; path: string; route: string }[],
) {
	for (const spec of specs) {
		const path = above ? `${above}${PATH}${spec.label}` : spec.label;
		out.set(spec.route, path);
		if (spec.drop) listed.push({ drop: spec.drop, path, route: spec.route });
		walk(spec.children ?? [], path, out, listed);
	}
}
const takes = (spec: PlaceSpec, kind: string): boolean =>
	(spec.children ?? []).some(
		(child) =>
			(child.drop !== undefined &&
				child.drop.blocked === undefined &&
				accepts(child.drop.accepts, kind)) ||
			takes(child, kind),
	);

/** A run of places that nest, as the WAI-ARIA tree: one tab stop on the current place's row (else the first), Up and Down between the visible rows, Right to open a branch and to step into it, Left to fold it and to step out to its parent, Home and End, Enter to open the place. */
export function PlaceTree(props: {
	specs: readonly PlaceSpec[];
	label: string;
	route: string | undefined;
	trail: readonly PlaceSpec[];
	onPlace?: () => void;
}) {
	const { specs, label, route, trail, onPlace } = props;
	const { chosen, choose } = useFolds();
	const folded = useMemo(
		() => placesFolded(specs, chosen, trail),
		[specs, chosen, trail],
	);
	const rows = useMemo(
		() => treeRows(specs, { key: keyOf, children: childrenOf }, folded),
		[specs, folded],
	);
	const { paths, drops } = useMemo(() => {
		const paths = new Map<string, string>();
		const drops: { drop: Drop; path: string; route: string }[] = [];
		walk(specs, "", paths, drops);
		return { paths, drops };
	}, [specs]);
	useListedDrops(drops);
	const [active, setActive] = useState<string>();
	const stop = treeStop(rows, active ?? route);
	const box = useRef<HTMLDivElement>(null);
	const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
		const { target } = event;
		if (!(target instanceof HTMLElement)) return;
		if (target.getAttribute("role") !== "treeitem") return;
		if (event.key === " ") {
			event.preventDefault();
			return;
		}
		if (event.key === "Enter") {
			event.preventDefault();
			target.querySelector("a")?.click();
			return;
		}
		const at = rows.findIndex((each) => each.key === target.dataset.key);
		const move = treeMove(rows, at, event.key);
		if (!move) return;
		event.preventDefault();
		if ("focus" in move) {
			box.current
				?.querySelectorAll<HTMLElement>('[role="treeitem"]')
				[move.focus]?.focus();
		} else choose(move.fold, move.open);
	};
	return (
		<div
			ref={box}
			role="tree"
			aria-label={label}
			onKeyDown={onKeyDown}
			onFocus={(event) => {
				const { target } = event;
				if (!(target instanceof HTMLElement)) return;
				const key =
					target.closest<HTMLElement>('[role="treeitem"]')?.dataset.key;
				if (key !== undefined) setActive(key);
			}}
			className={TREE}
		>
			{rows.map((each, index) => (
				<TreeRow
					key={each.key}
					spec={each.item}
					path={paths.get(each.key) ?? each.item.label}
					depth={each.depth}
					size={each.size}
					place={each.place}
					branch={each.branch}
					open={each.open}
					tabbable={index === stop}
					current={each.key === route}
					onPath={trail.some((one) => one.route === each.key)}
					onToggle={() => choose(each.key, !each.open)}
					onPlace={onPlace}
				/>
			))}
		</div>
	);
}

function TreeRow(props: {
	spec: PlaceSpec;
	path: string;
	depth: number;
	size: number;
	place: number;
	branch: boolean;
	open: boolean;
	tabbable: boolean;
	current: boolean;
	onPath: boolean;
	onToggle: () => void;
	onPlace?: () => void;
}) {
	const { spec, branch, open, current, onPath, onToggle, onPlace } = props;
	const words = useWords();
	const { mark, over } = useDrop(spec.drop, spec.route, props.path);
	const hold = useHold(
		branch && !open
			? { wants: (kind) => takes(spec, kind), open: onToggle }
			: undefined,
	);
	const state = current ? "selected" : "rest";
	const ink = current || onPath ? "selected" : "rest";
	const stepped = onPath ? "true" : undefined;
	const folder = branch && !isPage(spec.route);
	const level: VarStyle = { "--level": props.depth };
	return (
		<div
			role="treeitem"
			tabIndex={props.tabbable ? 0 : -1}
			aria-level={props.depth + 1}
			aria-setsize={props.size}
			aria-posinset={props.place}
			aria-expanded={branch ? open : undefined}
			aria-current={current ? "page" : stepped}
			data-key={spec.route}
			{...mark}
			{...hold}
			style={level}
			className={cn(
				placeRow({ state }),
				NAV_ROW_BOX,
				ROW,
				current ? ROW_SELECTED_PRESS : PRESS_WASH,
				over && DROP_ON,
			)}
		>
			{props.depth > 0 ? (
				<span aria-hidden="true" className={PLACE_NEST} />
			) : null}
			<a
				href={spec.route}
				tabIndex={-1}
				onClick={(event) => {
					if (folder) {
						event.preventDefault();
						onToggle();
						return;
					}
					follow(event);
					onPlace?.();
				}}
				className={HIT}
			>
				<span className={placeGlyph(ink)}>
					<Icon name={spec.icon} />
				</span>
				<span className={placeLabel(ink)}>{spec.label}</span>
				{spec.count ? (
					<span className={cn(text({ role: "caption" }), PLACE_COUNT)}>
						{spec.count}
					</span>
				) : null}
			</a>
			{branch ? (
				<span className={OVER_HIT}>
					<IconButtonBase
						icon="ChevronDown"
						open={open}
						label={`${open ? words.collapse : words.expand} ${spec.label}`}
						tabIndex={-1}
						onClick={onToggle}
					/>
				</span>
			) : null}
		</div>
	);
}
