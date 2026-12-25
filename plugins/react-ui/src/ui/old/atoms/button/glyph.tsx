import { Button as BaseButton } from "@base-ui/react/button";
import { Tooltip } from "@base-ui/react/tooltip";
import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import { FieldDisabled } from "@slotform/ui-core/react/field";
import {
	ICON_BUTTON_DESTRUCTIVE,
	ICON_BUTTON_PRIMARY,
	type IconButtonFit,
	iconButton,
	LAYER_TOOLTIP,
	TOOLTIP,
	TOOLTIP_CUT,
} from "@slotform/ui-core/roster/button";
import { POPOVER_POSITIONER } from "@slotform/ui-core/roster/shared";
import { type ReactElement, type ReactNode, use, useContext } from "react";
import { spacing } from "../../../lib/measure.ts";
import { useCoarse } from "../../../lib/media.ts";
import { follow } from "../../../lib/navigate.ts";
import { PAINT_BOX } from "../../../lib/paint.tsx";
import { PortalContainer } from "../../../lib/portal.ts";
import { hid } from "../../../lib/rest.ts";
import { Swap } from "../../../lib/swap.tsx";
import { Icon } from "../icon/index.tsx";
import { Spinner } from "../spinner/index.tsx";
import { Turn } from "../turn.tsx";
import { FADE_IN, FADE_OUT, type Handed, LOOK } from "./look.ts";

const BOX = "relative inline-flex items-center justify-center shrink-0";
const INSET = "focus-ring-inside";
const GLYPH_PRESS =
	"hover:bg-wash-hover hover:text-ink-body active:bg-wash-press active:text-ink-body aria-expanded:bg-wash-press aria-expanded:text-ink-body";
const DISCLOSE =
	"hover:bg-wash-hover hover:text-ink-body active:bg-wash-press active:text-ink-body";
const SPINNER_LAYER = cn(
	"absolute inset-0 flex items-center justify-center",
	FADE_IN,
);
const PAINT_GLYPH = cn(PAINT_BOX, "rounded-chip *:invisible");
export const SHOW_AFTER = 500;

function glyphLook(
	kind: "primary" | "secondary",
	muted: boolean | undefined,
	rest: string,
): string {
	if (muted) return LOOK[kind].blocked;
	if (kind === "primary") return LOOK.primary.press;
	return rest;
}

/** The icon act every Button's icon form and every popup trigger renders. Outside the package's exports: a molecule hands it to a trigger's `render`. */
export function IconButtonBase({
	icon,
	fit,
	label,
	pending,
	inset: framed,
	painted,
	open,
	destructive,
	primary,
	blocked,
	...handed
}: Handed & {
	icon: IconName;
	fit?: IconButtonFit;
	label: string;
	destructive?: boolean;
	primary?: boolean;
	pending?: boolean;
	inset?: boolean;
	painted?: boolean;
	open?: boolean;
	blocked?: boolean;
}) {
	const disabled =
		useContext(FieldDisabled) || handed.disabled === true || pending === true;
	const inset = framed || fit === "field";
	const kind = primary ? "primary" : "secondary";
	const rest = open === undefined ? GLYPH_PRESS : DISCLOSE;
	const look = painted ? undefined : glyphLook(kind, disabled || blocked, rest);
	return (
		<Named label={label}>
			<BaseButton
				{...handed}
				aria-label={label}
				aria-busy={pending || undefined}
				aria-disabled={disabled || blocked || undefined}
				inert={painted || undefined}
				disabled={disabled}
				focusableWhenDisabled
				className={cn(
					iconButton({ fit }),
					destructive && ICON_BUTTON_DESTRUCTIVE,
					primary && ICON_BUTTON_PRIMARY,
					BOX,
					inset && INSET,
					pending ? undefined : look,
				)}
			>
				<span
					className={cn(
						"inline-flex",
						pending && FADE_OUT,
						painted && PAINT_GLYPH,
					)}
				>
					{open === undefined ? (
						<Swap id={icon} scale>
							<Icon name={icon} fit="control" />
						</Swap>
					) : (
						<Turn
							name="ChevronDown"
							fit="control"
							turned={!open}
							by="quarter"
						/>
					)}
				</span>
				{pending ? (
					<span className={SPINNER_LAYER}>
						<Spinner />
					</span>
				) : null}
			</BaseButton>
		</Named>
	);
}

function handedByDialog(event: Event): boolean {
	if (!(event instanceof FocusEvent) || !(event.target instanceof Element))
		return false;
	const dialog = event.target.closest('[role="dialog"]');
	if (!dialog) return false;
	return !(
		event.relatedTarget instanceof Node && dialog.contains(event.relatedTarget)
	);
}

/** The tooltip's popup: a name in the popover's ground, standing a pair off its anchor (the trigger inside a `Tooltip.Root`, else the `anchor` it is given). Outside the package's exports; the cut-text tooltip draws it too. */
export function NamePopup(props: {
	anchor?: Element;
	cut?: boolean;
	instant?: boolean;
	children: ReactNode;
}) {
	const container = use(PortalContainer);
	return (
		<Tooltip.Portal container={container}>
			<Tooltip.Positioner
				anchor={props.anchor}
				className={POPOVER_POSITIONER}
				sideOffset={() => spacing("gap")}
			>
				<Tooltip.Popup
					{...(props.instant ? { "data-instant": "delay" } : {})}
					className={cn(props.cut ? TOOLTIP_CUT : TOOLTIP, LAYER_TOOLTIP)}
				>
					{props.children}
				</Tooltip.Popup>
			</Tooltip.Positioner>
		</Tooltip.Portal>
	);
}

/** A name shown as a tooltip over its trigger, off on touch, or while `off` (a trigger that wears the name only some of the time keeps its place in the tree). Outside the package's exports; a row's marks wear it too. */
export function Named(props: {
	label: string;
	off?: boolean;
	children: ReactElement;
}) {
	const touch = useCoarse();
	return (
		<Tooltip.Root
			disabled={touch || props.off}
			disableHoverablePopup
			onOpenChange={(open, details) => {
				if (!open) hid();
				if (
					open &&
					details.reason === "trigger-focus" &&
					handedByDialog(details.event)
				)
					details.cancel();
				if (!open && details.reason === "escape-key")
					details.allowPropagation();
			}}
		>
			<Tooltip.Trigger delay={SHOW_AFTER} render={props.children} />
			<NamePopup>{props.label}</NamePopup>
		</Tooltip.Root>
	);
}

export function PaintedAct({ fit }: { fit?: IconButtonFit }) {
	return <IconButtonBase icon="Ellipsis" fit={fit} label="" painted />;
}

/** The icon act that goes to a route: an anchor in the icon form's look, for a back or close act. Outside the package's exports. */
export function IconButtonLink(props: {
	icon: IconName;
	fit?: IconButtonFit;
	label: string;
	href: string;
	tabIndex?: -1;
}) {
	return (
		<Named label={props.label}>
			<a
				href={props.href}
				onClick={follow}
				tabIndex={props.tabIndex}
				aria-label={props.label}
				className={cn(iconButton({ fit: props.fit }), BOX, GLYPH_PRESS)}
			>
				<Icon name={props.icon} fit="control" />
			</a>
		</Named>
	);
}
