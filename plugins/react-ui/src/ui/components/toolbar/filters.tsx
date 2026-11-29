import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import { cn } from "@slotform/ui-core/cn";
import type { ToolbarFilter } from "@slotform/ui-core/descriptors";
import { filterChip } from "@slotform/ui-core/list-state";
import { useOptions } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { type Fielded, paints } from "@slotform/ui-core/read";
import type { OptionText } from "@slotform/ui-core/reason";
import {
	LAYER_POPOVER,
	POPOVER,
	POPOVER_POSITIONER,
} from "@slotform/ui-core/roster/shared";
import {
	TOOLBAR_FILTERS,
	TOOLBAR_FILTERS_POPOVER,
} from "@slotform/ui-core/roster/toolbar";
import { use, useRef, useState } from "react";
import { IconButtonBase } from "../../atoms/button/glyph.tsx";
import { ChipBase } from "../../atoms/chip/base.tsx";
import { useAct } from "../../lib/act.ts";
import { useQuietGuards } from "../../lib/guards.ts";
import { spacing } from "../../lib/measure.ts";
import { useTouch } from "../../lib/media.ts";
import { PortalContainer } from "../../lib/portal.ts";
import { ButtonBase } from "../button/base.tsx";
import { FormField } from "../form-field/index.tsx";
import { SheetBase } from "../sheet/base.tsx";

type Readable<F> = F extends { options: infer O }
	? Omit<F, "options"> & { options: Fielded<O, OptionText> }
	: never;
export type FilterProp = Readable<ToolbarFilter>;

const POPUP = "flex flex-col min-w-0 max-h-(--available-height)";
const PANEL = "flex flex-col min-h-0 overflow-y-auto overscroll-contain";
const CLEAR = "flex items-start";

function clear(filter: FilterProp) {
	return filter.several ? filter.onChange([]) : filter.onChange(null);
}

/** One set filter's removable chip, "Work type: Change", over its options as they stand: painted while the read waits, and its value as given when the read ended, so nothing set is hidden. */
export function FilterChip({ filter }: { filter: FilterProp }) {
	const { drawn } = useOptions(filter.options);
	const acting = useAct("toast");
	if (paints(drawn)) return <ChipBase label="" family="neutral" painted />;
	return (
		<ChipBase
			family="neutral"
			label={filterChip(filter, drawn.painted ? [] : drawn.value)}
			onRemove={() => acting.attempt(true, { onAct: () => clear(filter) })}
		/>
	);
}

function Fields(props: { filters: readonly FilterProp[]; set: number }) {
	const words = useWords();
	const panel = useRef<HTMLDivElement>(null);
	const clearAll = () => {
		panel.current?.querySelector("button")?.focus();
		return Promise.all(props.filters.map(clear));
	};
	return (
		<div ref={panel} className={cn(TOOLBAR_FILTERS, PANEL)}>
			{props.filters.map(({ label, ...picker }) =>
				picker.several ? (
					<FormField<unknown, string>
						key={label}
						label={label}
						picker={picker}
					/>
				) : (
					<FormField<unknown, string | null>
						key={label}
						label={label}
						picker={picker}
					/>
				),
			)}
			{props.set > 0 ? (
				<div className={CLEAR}>
					<ButtonBase act="quiet" label={words.clearFilters} onAct={clearAll} />
				</div>
			) : null}
		</div>
	);
}

/** The one act a toolbar draws for its filters where they fold (three or more on the desktop, any on touch), "Filters" and the count of those set: it opens the filters as labelled picks, in a popover under it on the desktop and a sheet on touch. */
export function FiltersAct(props: {
	filters: readonly FilterProp[];
	set: number;
}) {
	const words = useWords();
	const touch = useTouch();
	const container = use(PortalContainer);
	useQuietGuards();
	const [open, setOpen] = useState(false);
	const [sheet] = useState(() => Dialog.createHandle<unknown>());
	const act = touch ? (
		<IconButtonBase icon="ListFilter" label={words.filters} pending={false} />
	) : (
		<ButtonBase
			act="secondary"
			icon="ListFilter"
			label={words.filters}
			count={props.set > 0 ? props.set : undefined}
			pending={false}
		/>
	);
	const fields = <Fields filters={props.filters} set={props.set} />;
	if (touch)
		return (
			<>
				<Dialog.Trigger handle={sheet} render={act} />
				<SheetBase
					handle={sheet}
					open={open}
					onOpen={() => setOpen(true)}
					onClose={() => setOpen(false)}
					title={words.filters}
				>
					{fields}
				</SheetBase>
			</>
		);
	return (
		<Popover.Root modal={false} open={open} onOpenChange={setOpen}>
			<Popover.Trigger render={act} />
			<Popover.Portal container={container}>
				<Popover.Positioner
					className={POPOVER_POSITIONER}
					align="start"
					sideOffset={() => spacing("gap")}
				>
					<Popover.Popup
						aria-label={words.filters}
						className={cn(
							POPOVER,
							LAYER_POPOVER,
							TOOLBAR_FILTERS_POPOVER,
							POPUP,
						)}
					>
						{fields}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	);
}
