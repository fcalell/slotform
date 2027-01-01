import { Switch as Control, SwitchThumb } from "@ui-sdk/react/switch";
import type { ReactNode } from "react";
import { useHeld } from "../../lib/act.ts";
import { type Leading, leadingOf } from "../icon/index.tsx";
import { Slot } from "../row/body.tsx";

export interface SwitchProps {
	label: string;
	on: boolean;
	/** The switch stands as pressed while a promise that it returns is open, and goes back if it fails. */
	onChange: (on: boolean) => unknown;
}

function Track({
	label,
	on,
	onChange,
	className,
	children,
}: Omit<SwitchProps, "label"> & {
	label?: string;
	className: string;
	children?: ReactNode;
}) {
	const [now, hold] = useHeld(on);
	return (
		<Control
			aria-label={label}
			checked={now}
			onCheckedChange={(next, { reason }) => {
				if (reason === "press") hold(next, () => onChange(next));
			}}
			className={className}
		>
			{children}
			<span
				className={`flex h-5.5 w-9.5 shrink-0 rounded-full p-0.5 transition-colors forced-colors:outline ${now ? "bg-act" : "bg-ink-3"}`}
			>
				<SwitchThumb
					className={`size-4.5 rounded-full bg-page transition-transform forced-colors:bg-[ButtonText] forced-colors:forced-color-adjust-none ${now ? "translate-x-4" : ""}`}
				/>
			</span>
		</Control>
	);
}

/** On or off, at the end of a row or beside a label. */
export function Switch(props: SwitchProps) {
	return (
		<Track
			{...props}
			className="reach relative -m-2.5 rounded-xl p-2.5 -outline-offset-2"
		/>
	);
}

/** A row that is a switch as a whole. With `onOpen` the row opens something, and only the switch at its end switches. */
export function SwitchRow({
	icon,
	title,
	line,
	on,
	onChange,
	onOpen,
}: Omit<SwitchProps, "label"> & {
	icon: Leading;
	title: string;
	line?: string;
	/** What a press on the row does, beside the switch. */
	onOpen?: () => void;
}) {
	const at = line ? "items-start py-(--row-padding)" : "items-center";
	const look =
		"row-reach flex rounded-xl text-body text-ink transition-colors hover:bg-surface";
	const said = (
		<>
			<Slot>{leadingOf(icon)}</Slot>
			<span className="min-w-0 flex-1">
				<span className="block truncate">{title}</span>
				{line && (
					<span className="block text-pretty text-ink-2 text-small">
						{line}
					</span>
				)}
			</span>
		</>
	);
	if (onOpen)
		return (
			<div className={look}>
				<button
					type="button"
					onClick={onOpen}
					className={`flex min-w-0 flex-1 gap-3 pl-(--row-inset) text-left ${at}`}
				>
					{said}
				</button>
				<span className={`flex px-(--row-inset) ${at}`}>
					<Switch label={title} on={on} onChange={onChange} />
				</span>
			</div>
		);
	return (
		<Track
			on={on}
			onChange={onChange}
			className={`gap-3 px-(--row-inset) text-left ${look} ${at}`}
		>
			{said}
		</Track>
	);
}
