import { Switch as Base } from "@base-ui/react/switch";
import { cn } from "@slotform/ui-core/cn";
import type { Draft } from "@slotform/ui-core/react/acts";
import { switchThumb, switchTrack } from "@slotform/ui-core/roster/switch";
import { useHeldDraft } from "../../lib/act.ts";
import { PAINT_CONTROL } from "../../lib/paint.tsx";
import type { SwitchProps } from "./index.tsx";

const HIT =
	"group/toggle inline-flex shrink-0 items-center justify-center min-h-target min-w-target outline-none";
const RING =
	"in-data-[modality=keyboard]:group-focus-visible/toggle:outline-2 group-focus-visible/toggle:outline-offset-2 group-focus-visible/toggle:outline-ring";
const OFF =
	"inline-flex shrink-0 items-center justify-start group-not-data-disabled/toggle:group-hover/toggle:bg-switch-off-hover group-not-data-disabled/toggle:group-active/toggle:bg-switch-off-hover group-data-disabled/toggle:bg-fill-disabled";
const ON =
	"inline-flex shrink-0 items-center justify-start group-not-data-disabled/toggle:group-hover/toggle:bg-toggle-on-hover group-not-data-disabled/toggle:group-active/toggle:bg-toggle-on-hover group-data-disabled/toggle:bg-fill-disabled";
const THUMB = "data-disabled:bg-ink-disabled";

/** The track and thumb every Switch renders, on the `draft` its host holds: a field hosts the draft of its switch and draws a rejection in its own line. */
export function SwitchBase({
	draft,
	onChange,
	label,
	painted: given,
	disabled,
}: Omit<SwitchProps, "checked"> & {
	draft: Draft<boolean>;
	painted?: boolean;
	disabled?: boolean;
}) {
	const ended = draft.ended;
	const painted = given || (draft.painted && !ended);
	const absent = painted || ended;
	const on = draft.value && !absent;
	const state = on ? "on" : "off";
	return (
		<Base.Root
			nativeButton
			render={<button type="button" />}
			checked={on}
			onCheckedChange={(next) => {
				draft.change(next, () => onChange(next));
			}}
			aria-label={label}
			inert={painted || undefined}
			disabled={disabled}
			aria-disabled={ended || undefined}
			className={HIT}
		>
			<span
				className={cn(
					switchTrack({ state }),
					on ? ON : OFF,
					RING,
					painted && PAINT_CONTROL,
				)}
			>
				<Base.Thumb
					className={cn(switchThumb({ state }), THUMB, absent && "invisible")}
				/>
			</span>
		</Base.Root>
	);
}

/** A Switch that holds its own draft, as a bare one and a row's toggle do; a rejection toasts. Outside the package's exports. */
export function HeldSwitch({
	checked,
	onChange,
	label,
	painted,
	disabled,
}: SwitchProps & { painted?: boolean; disabled?: boolean }) {
	return (
		<SwitchBase
			draft={useHeldDraft(checked)}
			onChange={onChange}
			label={label}
			painted={painted}
			disabled={disabled}
		/>
	);
}
