import { Field } from "@base-ui/react/field";
import { cn } from "@slotform/ui-core/cn";
import type { RowLeading } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import { rowMark, TREE_BLEED, TREE_RAIL } from "@slotform/ui-core/roster/row";
import type { ChipFamily, Words } from "@slotform/ui-core/tokens";
import type { ReactNode } from "react";
import { NOOP } from "../../lib/noop.ts";
import { AvatarBase } from "../avatar/base.tsx";
import { IconButtonBase, Named } from "../button/glyph.tsx";
import { Icon, IconBase } from "../icon/index.tsx";
import { StatusDot } from "../status/dot.tsx";
import { HeldCheckbox } from "../switch/checkbox.tsx";

const FIRST_LINE = "flex shrink-0 items-center h-line-body";
const NAMED_LEADING = "relative pointer-events-auto touch:pointer-events-none";
const GLYPH = "flex text-ink-meta";
const TREE = "flex shrink-0 self-stretch";

export interface RowTree {
	depth: number;
	/** The depth of the row drawn under it (0 for none): the hairline between the two starts at that row's rail, so a child's indent reads as its parent's and no blank column is ruled. */
	under: number;
	/** The row's place among its siblings (`place` of `size`, from 1), which the rows a window leaves unmounted do not tell. */
	size: number;
	place: number;
	/** The item's key, which the tree's keys find the row by. */
	key: string;
	fold: { open: boolean; onToggle: () => void } | undefined;
	tabbable: boolean;
}

const FIRST_TOP = "self-start";

export function First(props: {
	on: boolean;
	top?: boolean;
	children: ReactNode;
}) {
	if (!props.on) return props.children;
	return (
		<span className={cn(FIRST_LINE, props.top && FIRST_TOP)}>
			{props.children}
		</span>
	);
}

export function TreeLead(props: { tree: RowTree }) {
	const { tree } = props;
	const levels = Array.from({ length: tree.depth }, (_, level) => level);
	if (levels.length === 0) return null;
	return (
		<span className={cn(TREE, TREE_BLEED)}>
			{levels.map((level) => (
				<span key={level} className={TREE_RAIL} />
			))}
		</span>
	);
}

export function treeFold(
	tree: RowTree,
	named: string,
	words: Words,
): ReactNode {
	const { fold } = tree;
	if (!fold) return null;
	return (
		<IconButtonBase
			icon="ChevronDown"
			open={fold.open}
			label={`${fold.open ? words.collapse : words.expand} ${named}`}
			aria-expanded={fold.open}
			tabIndex={-1}
			onClick={fold.onToggle}
		/>
	);
}

export function Leading(props: {
	leading: RowLeading;
	named: string;
	painted: boolean;
	tabIndex?: -1;
}) {
	const words = useWords();
	const { leading, painted, tabIndex } = props;
	if (painted) {
		if ("check" in leading)
			return <HeldCheckbox checked={false} onChange={NOOP} label="" painted />;
		if ("avatar" in leading) return <AvatarBase name="" painted />;
		if ("tone" in leading) return <StatusDot tone="done" painted />;
		if ("mark" in leading)
			return <span aria-hidden className={rowMark({ family: "neutral" })} />;
		return <IconBase name="File" stroke="line" painted />;
	}
	if ("check" in leading)
		return (
			<Field.Root disabled={leading.check.blocked !== undefined}>
				<HeldCheckbox
					checked={leading.check.checked}
					onChange={leading.check.onChange}
					label={props.named}
					tabIndex={tabIndex}
				/>
			</Field.Root>
		);
	if ("avatar" in leading)
		return <AvatarBase name={leading.avatar.name} src={leading.avatar.src} />;
	if ("tone" in leading)
		return (
			<StatusDot
				tone={leading.tone}
				label={leading.label ?? words[leading.tone]}
			/>
		);
	if ("mark" in leading) return <TypeMark leading={leading} />;
	return (
		<span className={GLYPH}>
			<Icon name={leading.icon} />
		</span>
	);
}

function TypeMark({
	leading,
}: {
	leading: { mark: string; family: ChipFamily; label?: string };
}) {
	const { mark, family, label } = leading;
	if (label === undefined)
		return (
			<span aria-hidden className={rowMark({ family })}>
				{mark}
			</span>
		);
	return (
		<Named label={label}>
			<span
				role="img"
				aria-label={label}
				className={cn(rowMark({ family }), NAMED_LEADING)}
			>
				{mark}
			</span>
		</Named>
	);
}
