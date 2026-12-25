import { Dialog } from "@base-ui/react/dialog";
import { Drawer } from "@base-ui/react/drawer";
import { cn } from "@slotform/ui-core/cn";
import { LAYER_CARD } from "@slotform/ui-core/roster/shared";
import {
	LAYER_SCRIM,
	LAYER_SHEET_BOTTOM,
	SCRIM,
	SHEET,
	SHEET_CENTERED,
	SHEET_DESKTOP,
} from "@slotform/ui-core/roster/sheet";
import {
	createContext,
	type KeyboardEvent,
	type ReactNode,
	type RefObject,
	use,
	useId,
	useRef,
} from "react";
import { PageTitle } from "../../../lib/container.ts";
import { useViewportFits } from "../../../lib/fit.ts";
import { firstTabbable } from "../../../lib/focus.ts";
import { HeadingContext } from "../../../lib/heading.ts";
import { typesInto } from "../../../lib/modality.ts";
import { useOpener } from "../../../lib/opener.ts";
import { PortalContainer } from "../../../lib/portal.ts";
import { SHEET_BACKDROP } from "../../../lib/walk-classes.ts";

const LAYER_BOTTOM = `${SHEET_BACKDROP} flex flex-col justify-end pt-page`;
const LAYER_CENTRED = `${SHEET_BACKDROP} flex items-center justify-center`;
const LAYER_DESKTOP = `${SHEET_BACKDROP} flex flex-col items-center pt-[12dvh] pb-page`;
const BOX_CARD = "max-h-full min-h-0";
const BOX = "@container/page relative flex flex-col focus-visible:outline-none";
const BOX_VIEW = "relative size-full pointer-events-none";
const BOX_BOTTOM = "max-h-full pb-safe [anchor-name:--docked-foot]";
const BOX_TALL = "grow";
const BOX_FLOAT = "max-w-full";
const CONTENT = "contents";

/** The id of the title that names the layer, which its `SheetHead` draws. Outside the package's exports. */
export const SheetLayerContext = createContext("");

/** Where the viewport is narrower than the split floor the layer is a box raised from the bottom edge, elsewhere a card under a static top inset (a decision's card centred); the pointer never chooses. */
export function useRaised(): boolean {
	return !useViewportFits();
}

/** A modal layer over the scrim: raised from the bottom edge where the viewport is narrow (`useRaised`), else a card under a static top inset, a decision's card centred, a view over the whole layer. One drawer draws both, so crossing the floor keeps its contents, focus and edits; a swipe down dismisses either. */
export function SheetLayer({
	open,
	onOpen,
	onClose,
	handle,
	place,
	tall,
	label,
	onChange,
	onKeyDown,
	focus,
	resume,
	opener: held,
	nested,
	children,
}: {
	open: boolean;
	/** Hears a trigger tied by `handle` opening the layer. */
	onOpen?: () => void;
	/** Hears Escape, a press outside and a swipe down; while it leaves the layer open, the layer stays. */
	onClose: () => void;
	/** Ties a trigger elsewhere (a `Drawer.Trigger`) to the layer. */
	handle?: Drawer.Handle<unknown>;
	/** A decision is an alert, centred on the desktop; a view (an image's full size) is its children over the whole layer. */
	place?: "centred" | "view";
	/** A menu that searches stands the whole viewport height from its first frame, so its list does not jump as the filter narrows. */
	tall?: boolean;
	/** The layer's name where no `SheetHead` titles it (a view). */
	label?: string;
	/** Hears a field inside taking input. */
	onChange?: () => void;
	/** Hears a key pressed anywhere inside, bubbling from the focused element. */
	onKeyDown?: (event: KeyboardEvent<HTMLDivElement>) => void;
	/** What the layer opens focused on, in place of its first text field: a list the arrow keys walk. */
	focus?: RefObject<HTMLElement | null>;
	/** The field a task handed over from another presentation was in, which the layer opens focused on in place of its first text field. */
	resume?: (popup: HTMLElement | null) => HTMLElement | null;
	/** The control the layer's task was opened from, held above the layer where a docked presentation hands the task over, which takes focus back as it closes; without it the layer reads its own as it opens. */
	opener?: () => HTMLElement | null;
	/** A sheet opened over this one, drawn in this dialog's tree and outside its popup, so it takes none of the popup's contexts. */
	nested?: ReactNode;
	children?: ReactNode;
}) {
	const raised = useRaised();
	const own = useOpener(open && held === undefined);
	const opener = held ?? own;
	const container = use(PortalContainer);
	const titleId = useId();
	const popup = useRef<HTMLDivElement>(null);
	const firstField = () =>
		resume?.(popup.current) ?? firstTabbable(popup.current, typesInto) ?? true;
	const centred = place === "centred" && !raised;
	const view = place === "view";
	const bottom = raised && !view;
	const Layer = view ? Dialog : Drawer;
	const named = label === undefined ? titleId : undefined;
	const boxOf = () => {
		if (view) return cn(BOX_VIEW, LAYER_CARD);
		if (bottom)
			return cn(SHEET, BOX, BOX_BOTTOM, tall && BOX_TALL, LAYER_SHEET_BOTTOM);
		if (centred) return cn(SHEET_CENTERED, BOX, BOX_FLOAT, LAYER_CARD);
		return cn(SHEET_DESKTOP, BOX, BOX_FLOAT, BOX_CARD, LAYER_CARD);
	};
	const edge = bottom ? LAYER_BOTTOM : LAYER_DESKTOP;
	const layer = view || centred ? LAYER_CENTRED : edge;
	return (
		<Layer.Root
			handle={handle}
			open={open}
			onOpenChange={(next) => {
				if (next) onOpen?.();
				else onClose();
			}}
		>
			<Layer.Portal container={container}>
				<Layer.Backdrop className={cn(SCRIM, SHEET_BACKDROP, LAYER_SCRIM)} />
				<Layer.Viewport
					onMouseDown={(event) => {
						if (event.target === event.currentTarget) event.preventDefault();
					}}
					className={layer}
				>
					<Layer.Popup
						role={place === "centred" ? "alertdialog" : "dialog"}
						aria-modal
						aria-label={label}
						aria-labelledby={named}
						onChange={onChange}
						ref={popup}
						initialFocus={focus ?? firstField}
						finalFocus={() => opener() ?? true}
						onKeyDown={onKeyDown}
						className={boxOf()}
					>
						<SheetLayerContext value={titleId}>
							<PageTitle value={named}>
								<HeadingContext value={3}>
									{view ? (
										children
									) : (
										<Drawer.Content className={CONTENT}>
											{children}
										</Drawer.Content>
									)}
								</HeadingContext>
							</PageTitle>
						</SheetLayerContext>
					</Layer.Popup>
				</Layer.Viewport>
			</Layer.Portal>
			{nested}
		</Layer.Root>
	);
}
