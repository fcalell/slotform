import { cn } from "@slotform/ui-core/cn";
import {
	SEGMENTED_CONTROL,
	segment,
	segmentLabel,
} from "@slotform/ui-core/roster/picker";
import {
	MODES,
	type Mode,
	PIXEL_DENSITIES,
	type PixelDensity,
} from "@slotform/ui-core/tokens";
import { useLayoutEffect, useState } from "react";

export interface View {
	mode: Mode;
	density: PixelDensity;
}

function pick<T extends string>(
	value: string | null,
	options: readonly T[],
	fallback: T,
): T {
	return options.find((option) => option === value) ?? fallback;
}

export function askedMode(fallback: Mode): Mode {
	const asked = new URLSearchParams(window.location.search).get("mode");
	return pick(asked, MODES, fallback);
}

export function applyMode(mode: Mode): void {
	document.documentElement.classList.toggle("dark", mode === "dark");
}

function readView(): View {
	const params = new URLSearchParams(window.location.search);
	const current = document.documentElement.classList.contains("dark")
		? "dark"
		: "light";
	return {
		mode: askedMode(current),
		density: pick(params.get("density"), PIXEL_DENSITIES, "desktop"),
	};
}

function applyView(view: View): void {
	applyMode(view.mode);
	document.documentElement.dataset.density = view.density;
}

function writeView(view: View): void {
	const url = new URL(window.location.href);
	url.searchParams.set("mode", view.mode);
	url.searchParams.set("density", view.density);
	window.history.replaceState(window.history.state, "", url);
}

export function useView(): [View, (next: View) => void] {
	const [view, setView] = useState(readView);
	useLayoutEffect(() => applyView(view), [view]);
	const change = (next: View) => {
		writeView(next);
		if (next.density === view.density) setView(next);
		else location.reload();
	};
	return [view, change];
}

export function ViewBar(props: { view: View; onChange: (next: View) => void }) {
	const { view, onChange } = props;
	return (
		<>
			<Toggle
				label="Mode"
				options={MODES}
				value={view.mode}
				onChange={(mode) => onChange({ ...view, mode })}
			/>
			<Toggle
				label="Density"
				options={PIXEL_DENSITIES}
				value={view.density}
				onChange={(density) => onChange({ ...view, density })}
			/>
		</>
	);
}

function Toggle<T extends string>(props: {
	label: string;
	options: readonly T[];
	value: T;
	onChange: (value: T) => void;
}) {
	return (
		<fieldset
			aria-label={props.label}
			className={cn("flex flex-row", SEGMENTED_CONTROL)}
		>
			{props.options.map((option) => {
				const state = option === props.value ? "selected" : "idle";
				return (
					<button
						key={option}
						type="button"
						aria-pressed={state === "selected"}
						className={cn(
							"flex items-center justify-center",
							segment({ state }),
						)}
						onClick={() => props.onChange(option)}
					>
						<span className={segmentLabel({ state })}>{option}</span>
					</button>
				);
			})}
		</fieldset>
	);
}
