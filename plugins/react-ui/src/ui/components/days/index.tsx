import { Calendar, CalendarDay, CalendarGrid } from "@ui-sdk/react/calendar";
import { use, useEffect, useEffectEvent, useMemo, useState } from "react";
import {
	calendarWords,
	dayAfter,
	inMonth,
	mondayOf,
	sameMonth,
	weeksOf,
} from "../../lib/days.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Opener } from "../../lib/opener.tsx";
import { Button, ButtonIcon, ButtonText } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";

const WEEK = Array.from({ length: 7 }, (_, i) => i);
const NONE: ReadonlySet<string> = new Set();

type Picking = {
	/** The chosen day, such as `2027-05-13`. */
	value?: string;
	/** The day that is today, written the same way. */
	today: string;
	onChange: (day: string) => void;
};

/** The days of a month, to choose one. */
export function Days({
	value,
	today,
	folds,
	busy = NONE,
	onSee,
	onChange,
}: Picking & {
	/** It shows one week, and its title opens the whole month. */
	folds?: boolean;
	/** The days with a dot, such as those with an event. */
	busy?: ReadonlySet<string>;
	/** Hears which days are shown, to read what is on them: the first one and how many. */
	onSee?: (from: string, days: number) => void;
}) {
	const { locale, labels } = use(UiLocale);
	const { weekday, numberOf, longDay, monthOf } = useMemo(
		() => calendarWords(locale),
		[locale],
	);
	const [open, setOpen] = useState(!folds);
	const [turned, setTurned] = useState<{
		from: string | undefined;
		to: string;
	}>();
	const seen = turned && turned.from === value ? turned.to : (value ?? today);
	const weeks = open ? weeksOf(seen) : [mondayOf(seen)];
	const from = weeks[0] ?? seen;
	const count = weeks.length * 7;
	const see = useEffectEvent((from: string, count: number) =>
		onSee?.(from, count),
	);
	useEffect(() => see(from, count), [from, count]);
	const turn = (by: number) =>
		setTurned({
			from: value,
			to: open ? inMonth(seen, by) : dayAfter(seen, by * 7),
		});
	return (
		<Calendar
			render={<section />}
			aria-label={labels.days}
			locale={locale}
			weekStartsOn={1}
			today={today}
			month={seen.slice(0, 7)}
			value={value ?? null}
			deselectable
			onValueChange={(next, details) => {
				if (typeof next === "string") onChange(next);
				else if (next === null && value) {
					details.cancel();
					onChange(value);
				}
			}}
			onFocusedChange={(day, { reason }) => {
				if (reason === "list-navigation") setTurned({ from: value, to: day });
			}}
		>
			<div className="flex items-center text-ink-2">
				{folds ? (
					<button
						type="button"
						aria-expanded={open}
						onClick={() => setOpen(!open)}
						className="-ml-3 flex h-11 items-center gap-1 rounded-xl px-3 font-semibold text-body text-ink hover:bg-surface @min-[900px]/app:h-9"
					>
						{monthOf(seen)}
						<span
							className={`transition-transform ${open ? "rotate-180" : ""}`}
						>
							<Icon name="ChevronDown" size="small" line="strong" />
						</span>
					</button>
				) : (
					<span className="font-semibold text-body text-ink">
						{monthOf(seen)}
					</span>
				)}
				<span className="flex-1" />
				{(value !== today || seen !== value) && (
					<span className="mr-3">
						<ButtonText
							label={labels.today}
							onAct={() => {
								setTurned(undefined);
								onChange(today);
							}}
						/>
					</span>
				)}
				<ButtonIcon
					icon="ChevronLeft"
					label={open ? labels.previousMonth : labels.previousWeek}
					onAct={() => turn(-1)}
				/>
				<span className="-mr-3 @min-[900px]/app:-mr-2">
					<ButtonIcon
						icon="ChevronRight"
						label={open ? labels.nextMonth : labels.nextWeek}
						onAct={() => turn(1)}
					/>
				</span>
			</div>
			<CalendarGrid className="-mx-1 mt-1 block text-center">
				<thead className="block">
					<tr className="grid grid-cols-7">
						{WEEK.map((index) => (
							<th
								key={index}
								scope="col"
								className="py-1 font-normal text-ink-3 text-small"
							>
								{weekday(dayAfter(from, index))}
							</th>
						))}
					</tr>
				</thead>
				<tbody className="block">
					{weeks.map((monday) => (
						<tr key={monday} className="grid grid-cols-7">
							{WEEK.map((index) => {
								const day = dayAfter(monday, index);
								const chosen = day === value;
								return (
									<CalendarDay
										key={day}
										value={day}
										aria-label={longDay(day)}
										aria-selected={chosen}
										className={`mx-auto flex size-11 cursor-pointer flex-col items-center justify-center rounded-xl text-body tabular-nums transition-colors @min-[900px]/app:size-10 ${
											chosen
												? "bg-act font-semibold text-on-act"
												: day === today
													? "font-semibold text-stone-ink hover:bg-surface"
													: open && !sameMonth(day, seen)
														? "text-ink-3 hover:bg-surface"
														: "text-ink hover:bg-surface"
										}`}
									>
										<span className="leading-5">{numberOf(day)}</span>
										<span
											className={`size-1 rounded-full ${busy.has(day) ? (chosen ? "bg-on-act" : "bg-ink-3") : ""}`}
										/>
									</CalendarDay>
								);
							})}
						</tr>
					))}
				</tbody>
			</CalendarGrid>
		</Calendar>
	);
}

/** A field that holds one day, and opens the month to choose another. */
export function DayPick({
	label,
	wrong,
	value,
	empty,
	today,
	none,
	onChange,
}: {
	/** What it holds. Inside a `Setting` its label is taken. */
	label?: string;
	wrong?: boolean;
	/** The chosen day, such as `2027-05-13`. */
	value?: string;
	/** What the field says without a day. */
	empty?: string;
	/** The day that is today, written the same way. */
	today: string;
	/** The day may stay open: what the button says that takes it out. */
	none?: { label: string; onNone: () => void };
	onChange: (day: string) => void;
}) {
	const { locale } = use(UiLocale);
	const { fullDay } = useMemo(() => calendarWords(locale), [locale]);
	return (
		<Opener
			label={label}
			wrong={wrong}
			value={value && fullDay(value, today)}
			empty={empty}
			opens="end"
		>
			{(close) => (
				<span className="block min-h-0 overflow-y-auto p-4">
					<Days
						value={value}
						today={today}
						onChange={(day) => {
							onChange(day);
							close();
						}}
					/>
					{none && value && (
						<span className="mt-2 grid">
							<Button
								size="row"
								label={none.label}
								onAct={() => {
									none.onNone();
									close();
								}}
							/>
						</span>
					)}
				</span>
			)}
		</Opener>
	);
}
