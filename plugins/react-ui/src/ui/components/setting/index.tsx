import {
	Field,
	FieldDescription,
	FieldError,
	FieldLabel,
} from "@ui-sdk/react/field";
import { createContext, type ReactNode, use } from "react";
import { type Leading, leadingOf } from "../icon/index.tsx";
import { Switch, type SwitchProps } from "../switch/index.tsx";

const FORM = "grid grid-cols-1 gap-4 @min-[900px]/app:gap-2";

const Named = createContext({ label: "", wrong: false });

export const useSetting = () => use(Named);

/** Settings, one under the other. */
export function Form({ children }: { children: ReactNode }) {
	return <div className={FORM}>{children}</div>;
}

/** Settings under a strong title. */
export function Part({
	title,
	note,
	rows,
	children,
}: {
	title: string;
	rows?: boolean;
	note?: string;
	children: ReactNode;
}) {
	return (
		<section>
			<div className="mb-2.5 flex items-end justify-between gap-4">
				<h2 className="font-semibold text-body text-ink">{title}</h2>
				{note && (
					<span className="text-right text-ink-2 text-small">{note}</span>
				)}
			</div>
			<div className={rows ? "-mt-1 grid grid-cols-1" : FORM}>{children}</div>
		</section>
	);
}

/** A label with its control. */
export function Setting({
	label,
	icon,
	hint,
	wrong,
	beside,
	children,
}: {
	label: string;
	icon?: Leading;
	hint?: string;
	wrong?: string;
	beside?: boolean;
	children: ReactNode;
}) {
	const under = wrong ?? hint;
	const Message = wrong === undefined ? FieldDescription : FieldError;
	return (
		<Field
			invalid={wrong !== undefined}
			className={`grid gap-x-4 gap-y-1 @min-[900px]/app:grid-cols-[min(9.5rem,30%)_minmax(0,1fr)] ${beside ? "grid-cols-[minmax(0,1fr)_auto] items-center" : "grid-cols-1"}`}
		>
			<FieldLabel className="flex min-h-6 min-w-0 items-center gap-2.5 text-body text-ink-2 @min-[900px]/app:min-h-9 @min-[900px]/app:self-start [&>svg]:size-4.5 [&>svg]:shrink-0">
				{icon && leadingOf(icon)}
				<span className="line-clamp-2 text-pretty leading-snug">{label}</span>
			</FieldLabel>
			<div
				className={`min-w-0 ${beside ? "flex h-11 items-center @min-[900px]/app:h-9" : ""}`}
			>
				<Named value={{ label, wrong: wrong !== undefined }}>{children}</Named>
			</div>
			{under && (
				<Message
					className={`text-pretty text-small @min-[900px]/app:col-start-2 @min-[900px]/app:mb-1.5 ${beside ? "col-span-2 @min-[900px]/app:col-span-1" : ""} ${wrong ? "text-failed-ink" : "text-ink-2"}`}
				>
					{under}
				</Message>
			)}
		</Field>
	);
}

/** A label with its switch. */
export function SwitchSetting({
	hint,
	...control
}: SwitchProps & { hint?: string }) {
	return (
		<Setting label={control.label} hint={hint} beside>
			<Switch {...control} />
		</Setting>
	);
}

export const CARD =
	"rounded-2xl p-3 shadow-[0_0_0_1px_color-mix(in_oklab,var(--ink)_12%,transparent)] @min-[900px]/app:p-4";

/** Controls that belong together, with a line around them. */
export function Card({ children }: { children: ReactNode }) {
	return <div className={CARD}>{children}</div>;
}
