import { type CSSProperties, type ReactNode, useId } from "react";
import { useHeld } from "../../lib/act.ts";
import type { Mode } from "../../lib/look.ts";
import { Icon } from "../icon/index.tsx";

const MODES: readonly { value: Mode; label: string }[] = [
	{ value: "system", label: "System" },
	{ value: "light", label: "Light" },
	{ value: "dark", label: "Dark" },
];

function Options({
	title,
	columns,
	children,
}: {
	title: string;
	columns: string;
	children: ReactNode;
}) {
	return (
		<fieldset>
			<legend className="mb-3 text-ink-3 text-small">{title}</legend>
			<div className={`grid gap-3 ${columns}`}>{children}</div>
		</fieldset>
	);
}

const ringed = (chosen: boolean) =>
	`rounded-xl outline-2 outline-offset-2 group-has-focus-visible:outline-stone ${chosen ? "outline-act" : "outline-transparent"}`;

function Sample({ mode, accent }: { mode: "light" | "dark"; accent: number }) {
	return (
		<span
			style={{ ["--accent" as keyof CSSProperties]: accent }}
			className={`${mode} flex min-w-0 flex-1 gap-1.5 bg-ground p-1.5`}
		>
			<span className="grid min-w-0 flex-1 content-start gap-2 rounded-md bg-page p-2.5">
				<span className="h-1.5 w-3/5 rounded-full bg-ink" />
				<span className="flex items-center gap-1.5">
					<span className="h-1.5 w-2 shrink-0 rounded-[2px] bg-stone" />
					<span className="h-1.5 flex-1 rounded-full bg-pressed" />
				</span>
				<span className="h-1.5 w-4/5 rounded-full bg-pressed" />
			</span>
		</span>
	);
}

/** Light, dark or the system's choice, each drawn as a small page. */
export function ModeChoice({
	title,
	value,
	accent,
	onChange,
}: {
	title: string;
	value: Mode;
	/** The hue that the small pages are drawn with. */
	accent: number;
	/** The new mode shows while a promise that it returns is open, and goes back if it fails. */
	onChange: (mode: Mode) => unknown;
}) {
	const group = useId();
	const [now, hold] = useHeld(value);
	return (
		<Options title={title} columns="grid-cols-3">
			{MODES.map(({ value: mode, label }) => {
				const chosen = now === mode;
				return (
					<label key={mode} className="group cursor-pointer">
						<input
							type="radio"
							name={group}
							checked={chosen}
							onChange={() => hold(mode, () => onChange(mode))}
							className="sr-only"
						/>
						<span className={`flex h-24 overflow-hidden ${ringed(chosen)}`}>
							{mode !== "dark" && <Sample mode="light" accent={accent} />}
							{mode !== "light" && <Sample mode="dark" accent={accent} />}
						</span>
						<span
							className={`mt-2.5 block text-center text-body ${chosen ? "font-semibold text-ink" : "text-ink-2"}`}
						>
							{label}
						</span>
					</label>
				);
			})}
		</Options>
	);
}

/** One of a few accents. Each is a hue with a name. */
export function AccentChoice({
	title,
	accents,
	value,
	onChange,
}: {
	title: string;
	/** Up to five. */
	accents: readonly { name: string; hue: number }[];
	value: number;
	/** The new accent shows while a promise that it returns is open, and goes back if it fails. */
	onChange: (hue: number) => unknown;
}) {
	const group = useId();
	const [now, hold] = useHeld(value);
	return (
		<Options title={title} columns="grid-cols-5">
			{accents.map(({ name, hue }) => {
				const chosen = hue === now;
				return (
					<label key={name} className="group cursor-pointer">
						<input
							type="radio"
							name={group}
							checked={chosen}
							onChange={() => hold(hue, () => onChange(hue))}
							className="sr-only"
						/>
						<span className={`flex justify-center ${ringed(chosen)}`}>
							<span
								style={{ ["--accent" as keyof CSSProperties]: hue }}
								className="light flex h-11 w-full items-center justify-center rounded-xl bg-stone text-page [.dark_&]:hidden"
							>
								{chosen && <Icon name="Check" size="large" line="strong" />}
							</span>
							<span
								style={{ ["--accent" as keyof CSSProperties]: hue }}
								className="dark hidden h-11 w-full items-center justify-center rounded-xl bg-stone text-page [.dark_&]:flex"
							>
								{chosen && <Icon name="Check" size="large" line="strong" />}
							</span>
						</span>
						<span
							className={`mt-2.5 block truncate text-center text-small ${chosen ? "font-semibold text-ink" : "text-ink-2"}`}
						>
							{name}
						</span>
					</label>
				);
			})}
		</Options>
	);
}
