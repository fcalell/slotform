import type { IconName } from "@slotform/ui-core/descriptors";
import { use } from "react";
import type { Act } from "../../lib/act.ts";
import type { Destination } from "../../lib/links.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Follow } from "../../lib/navigate.ts";
import { Button } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";

/** Something of the person that runs elsewhere now, such as a talk on another device. */
export interface Running {
	/** The kind of place where it runs. */
	icon: IconName;
	/** The name of the place, in a word or two. */
	name: string;
	/** What it does there, in a few words such as "Listening on Phone". */
	title: string;
}

const Pulse = () => (
	<span className="breathe absolute inset-0 rounded-[inherit] bg-live/12" />
);

/** The small sign of what runs elsewhere, at the end of a line of the menu. */
export function RunningMark({
	running: { icon, name, title },
}: {
	running: Running;
}) {
	return (
		<span
			title={title}
			className="relative -mr-1 flex h-6 min-w-0 items-center gap-1.5 rounded-lg bg-live/8 px-2 font-medium text-ink text-xs"
		>
			<Pulse />
			<span className="flex shrink-0 text-live *:size-3.5!">
				<Icon name={icon} size="small" line="strong" />
			</span>
			<span className="truncate">{name}</span>
		</span>
	);
}

/** The same sign as a link to the place that holds it, for a window without the menu. */
export function RunningLink({
	running,
	href,
	onFollow,
	label,
}: {
	running: Running;

	/** What the link opens, in a word. */
	label: string;
} & Destination) {
	const { labels } = use(UiLocale);
	return (
		<Follow onFollow={onFollow}>
			<a
				href={href}
				aria-label={labels.openRunning(running.title, label)}
				className="flex h-11 min-w-0 items-center pl-1 @min-[900px]/app:hidden"
			>
				<RunningMark running={running} />
			</a>
		</Follow>
	);
}

/** A line in a `Composer` for what runs elsewhere, with what ends it there and what brings it here. */
export function RunningStrip({
	running: { icon, name, title },
	state,
	end,
	here,
}: {
	running: Running;
	/** What it does now, in a word. */
	state: string;
	end: Act;
	here: Act;
}) {
	return (
		<section aria-label={title} className="flex items-center gap-2 p-1.5">
			<span className="relative flex size-10 shrink-0 items-center justify-center rounded-xl bg-live/8 text-live">
				<Pulse />
				<Icon name={icon} size="large" />
			</span>
			<span className="min-w-0 flex-1 pl-1">
				<span className="block truncate font-semibold text-ink text-small">
					{name}
				</span>
				<span role="status" className="block truncate text-ink-2 text-xs">
					{state}
				</span>
			</span>
			<Button size="strip" narrow {...end} />
			<Button size="strip" narrow {...here} primary />
		</section>
	);
}
