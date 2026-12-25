import { cn } from "@slotform/ui-core/cn";
import type {
	LinkSegment,
	ToolbarChip,
	ToolbarSearch,
} from "@slotform/ui-core/descriptors";
import { filterSet, filtersFold } from "@slotform/ui-core/list-state";
import { FieldOwned } from "@slotform/ui-core/react/field";
import { useWords } from "@slotform/ui-core/react/words";
import {
	TOOLBAR_CHIPS,
	TOOLBAR_LINE,
	TOOLBAR_ROW,
	TOOLBAR_SCOPES,
	TOOLBAR_SEARCH,
	TOOLBAR_TABS,
} from "@slotform/ui-core/roster/toolbar";
import type { ReactNode } from "react";
import { CHIP_LINES } from "../../../lib/chip-lines.ts";
import type { Closed } from "../../../lib/closed.ts";
import { useFits } from "../../../lib/fit.ts";
import { Chip } from "../chip/index.tsx";
import { Input } from "../input/index.tsx";
import { Picker } from "../picker/index.tsx";
import {
	FilterChip,
	type FilterProp,
	FiltersAct,
	type ScopeProp,
} from "./filters.tsx";
import { LinkSegments } from "./tabs.tsx";

const STRIP = "flex flex-col";
const ROW = "flex flex-wrap items-center";
const ACTS = "min-w-0 ms-auto";
const TABS = "flex";
const WHOLE_LINE = "w-full";
const SEARCH_WIDE = "max-w-none";
const CHIPS = "pb-gap";

/** A strip of controls over a list. */
export interface ToolbarProps extends Closed {
	/** The views of the list, each a label and the `href` it opens, drawn first in the row, before the filters and acts, as link segments (pill tabs at the `control` height on no track ground): the one the location selects is marked, and a press opens its href in place. */
	tabs?: readonly LinkSegment[];
	/** The scopes the list is read in, each a `Picker`'s own props with a `value` always chosen (an account, a lead, a repo): drawn after the tabs as bar picks under the label they are read by, at every width, never folded into Filters nor drawn as a removable chip, since the list has no meaning without them. */
	scopes?: readonly ScopeProp[];
	/** The search box: its value, what it hears and its hint; absent, the strip has none. */
	search?: ToolbarSearch;
	/** The filters, each a `Picker`'s own props (its `label`, which names it and no other filter, `options` as a list or a read, `value` and `onChange`; a `value` that is an array picks several). */
	filters?: readonly FilterProp[];
	/** The applied filters of the app's own, each a removable `Chip`, in a row under the search and the acts, after the filters' chips. */
	chips?: readonly ToolbarChip[];
	/** The acts at the bar fit (a filter's `Button` with its count, an icon `Button`), never a filled act and never a scope or a filter, which are `scopes` and `filters`. */
	children?: ReactNode;
}

/** One bar row with no hairline of its own: the `tabs` first, the `scopes` after them, the search after those growing up to the `column` width, then the filters and acts at the row's end, at the control height (where the strip is narrower than `tablet` the tabs and the scopes each take a line of their own, then the search leads the row and takes the width the acts leave, every filter folds into the Filters act, its glyph alone), the applied filters' chips in a line under it, drawn only while any is applied; below `tablet` it leaves with its list while a record stands alone. */
export function Toolbar({
	tabs,
	scopes = [],
	search,
	filters = [],
	chips,
	children,
}: ToolbarProps) {
	const words = useWords();
	const [fits, strip] = useFits();
	const folded = filtersFold(filters.length, !fits);
	const set = filters.filter(filterSet);
	const applied = (folded ? set.length : 0) + (chips?.length ?? 0);
	return (
		<div ref={strip} className={STRIP}>
			<div className={cn(TOOLBAR_ROW, TOOLBAR_LINE, ROW)}>
				{tabs ? (
					<nav
						aria-label={words.tabs}
						className={cn(TOOLBAR_TABS, TABS, !fits && WHOLE_LINE)}
					>
						<LinkSegments options={tabs} />
					</nav>
				) : null}
				{scopes.length > 0 ? (
					<fieldset
						aria-label={words.scope}
						className={cn(
							TOOLBAR_ROW,
							TOOLBAR_SCOPES,
							ROW,
							!fits && WHOLE_LINE,
						)}
					>
						{scopes.map((scope) => (
							<Picker<string> key={scope.label} {...scope} fit="bar" />
						))}
					</fieldset>
				) : null}
				{search ? (
					<div className={cn(TOOLBAR_SEARCH, !fits && SEARCH_WIDE)}>
						<Input
							label={words.search}
							kind="search"
							value={search.value}
							onChange={search.onChange}
							placeholder={search.placeholder}
						/>
					</div>
				) : null}
				{filters.length > 0 || children ? (
					<div className={cn(TOOLBAR_ROW, ROW, ACTS)}>
						{folded ? (
							<FiltersAct filters={filters} set={set.length} glyph={!fits} />
						) : (
							filters.map((filter) =>
								filter.several ? (
									<Picker<string> key={filter.label} {...filter} fit="bar" />
								) : (
									<Picker<string | null>
										key={filter.label}
										{...filter}
										fit="bar"
									/>
								),
							)
						)}
						<FieldOwned value>{children}</FieldOwned>
					</div>
				) : null}
			</div>
			{applied > 0 ? (
				<div className={cn(TOOLBAR_CHIPS, CHIPS, ROW, CHIP_LINES)}>
					{folded
						? set.map((filter) => (
								<FilterChip key={filter.label} filter={filter} />
							))
						: null}
					{chips?.map((chip) => (
						<Chip
							key={`${chip.family}:${chip.label}`}
							family={chip.family}
							label={chip.label}
							onRemove={chip.onRemove}
						/>
					))}
				</div>
			) : null}
		</div>
	);
}
