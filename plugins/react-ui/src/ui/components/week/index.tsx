import type { Ref } from "react";
import { follow } from "../../lib/navigate.ts";

const HOUR_PX = 52;
const HOURS = Array.from({ length: 24 }, (_, hour) => hour);
const LEAST_PX = 24;
const ALL = 24 * 60;

const px = (minutes: number) => (minutes / 60) * HOUR_PX;

const clock = (at: number) =>
	`${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;

const LOOKS = {
	plain: "bg-surface text-ink hover:bg-pressed",
	asked:
		"border border-stone border-dashed bg-page text-stone-ink hover:bg-surface",
	over: "bg-surface text-ink-3 hover:bg-pressed",
};

/** One column. */
export interface WeekDay {
	key: string;
	/** The whole date, for a screen reader. */
	name: string;
	/** The day in a few letters. */
	short: string;
	number: number;
	today?: boolean;
}

/** One event. Its times are minutes from the start of its day. */
export interface WeekEvent {
	key: string;
	title: string;
	/** The `key` of its day. */
	day: string;
	from: number;
	to: number;
	/** It takes the whole day, and stands above the hours. */
	whole?: boolean;
	/** `asked` waits for an answer, and `over` is past or cancelled. */
	look?: keyof typeof LOOKS;
	/** What shows on hover, such as the title and the hours. */
	tip?: string;
	href: string;
}

const lookOf = ({ look = "plain" }: WeekEvent) => LOOKS[look];
const columnsOf = (days: readonly WeekDay[]) => ({
	gridTemplateColumns: `2.5rem repeat(${days.length}, minmax(0, 1fr))`,
});

interface Placed {
	event: WeekEvent;
	lane: number;
	lanes: number;
}

function placed(events: readonly WeekEvent[]): readonly Placed[] {
	const done: Placed[] = [];
	let cluster: Placed[] = [];
	let end = -1;
	const close = () => {
		const lanes = Math.max(0, ...cluster.map(({ lane }) => lane)) + 1;
		done.push(...cluster.map((one) => ({ ...one, lanes })));
		cluster = [];
	};
	for (const event of [...events].sort((a, b) => a.from - b.from)) {
		if (event.from >= end) close();
		const busy = new Set(
			cluster
				.filter(({ event: other }) => other.to > event.from)
				.map(({ lane }) => lane),
		);
		let lane = 0;
		while (busy.has(lane)) lane += 1;
		cluster.push({ event, lane, lanes: 1 });
		end = Math.max(end, event.to);
	}
	close();
	return done;
}

/** How far down a time of day stands in `WeekHours`, to open a pane at it. */
export const weekOffset = (minutes: number): number => px(minutes);

/** The names of the days, and what takes a whole day. It stands in the `tools` of a wide pane, over `WeekHours`. */
export function WeekHead({
	days,
	events,
	ref,
}: {
	days: readonly WeekDay[];
	events: readonly WeekEvent[];
	ref?: Ref<HTMLDivElement>;
}) {
	const columns = columnsOf(days);
	const whole = events.filter(
		(event) => event.whole && days.some(({ key }) => key === event.day),
	);
	return (
		<div ref={ref} className="mt-4">
			<div className="grid" style={columns}>
				<span />
				{days.map(({ key, short, number, today }) => (
					<span
						key={key}
						className={`flex justify-center gap-1 pb-1 text-small tabular-nums ${today ? "font-semibold text-stone-ink" : "text-ink-2"}`}
					>
						<span>{short}</span>
						<span>{number}</span>
					</span>
				))}
			</div>
			{whole.length > 0 && (
				<div className="grid pb-1" style={columns}>
					<span className="text-ink-3 text-xs leading-6">All day</span>
					{days.map(({ key }) => (
						<span key={key} className="grid content-start gap-0.5 px-0.5">
							{whole
								.filter(({ day }) => day === key)
								.map((event) => (
									<a
										key={event.key}
										href={event.href}
										title={event.tip ?? event.title}
										onClick={follow}
										className={`h-6 truncate rounded-md px-1.5 text-left font-semibold text-xs leading-6 ${lookOf(event)}`}
									>
										{event.title}
									</a>
								))}
						</span>
					))}
				</div>
			)}
		</div>
	);
}

/** The hours of a few days side by side, with their events and the time now. */
export function WeekHours({
	days,
	events,
	now,
}: {
	days: readonly WeekDay[];
	events: readonly WeekEvent[];
	/** The time now, in minutes. It is drawn on the day that is today. */
	now: number;
}) {
	return (
		<div className="grid" style={columnsOf(days)}>
			<div aria-hidden className="relative" style={{ height: px(ALL) }}>
				{HOURS.slice(1).map((hour) => (
					<span
						key={hour}
						className="absolute -translate-y-1/2 text-ink-3 text-xs tabular-nums"
						style={{ top: px(hour * 60) }}
					>
						{clock(hour * 60)}
					</span>
				))}
			</div>
			{days.map(({ key, name, today }) => (
				<section
					key={key}
					aria-label={name}
					className="relative border-surface border-l"
					style={{
						backgroundImage: `repeating-linear-gradient(to bottom, var(--surface) 0 1px, transparent 1px ${HOUR_PX}px)`,
					}}
				>
					{placed(events.filter(({ day, whole }) => day === key && !whole)).map(
						({ event, lane, lanes }) => {
							const long = event.to - event.from;
							return (
								<a
									key={event.key}
									href={event.href}
									title={event.tip ?? event.title}
									onClick={follow}
									className={`absolute flex flex-col overflow-hidden rounded-lg px-1 py-1 text-left text-xs leading-4 transition-colors ${lookOf(event)}`}
									style={{
										top: px(event.from) + 1,
										height: Math.max(px(long) - 2, LEAST_PX),
										left: `calc(${(lane / lanes) * 100}% + 1px)`,
										width: `calc(${100 / lanes}% - 3px)`,
									}}
								>
									<span
										className={`max-w-full font-semibold tracking-tight ${long <= 45 ? "truncate" : long <= 60 ? "line-clamp-2" : "line-clamp-3"}`}
									>
										{event.title}
									</span>
									{long > 60 && (
										<span className="block truncate tabular-nums opacity-80">
											{clock(event.from)}
										</span>
									)}
								</a>
							);
						},
					)}
					{today && (
						<span
							aria-hidden
							className="pointer-events-none absolute inset-x-0 h-0.5 bg-stone"
							style={{ top: px(now) }}
						/>
					)}
				</section>
			))}
		</div>
	);
}
