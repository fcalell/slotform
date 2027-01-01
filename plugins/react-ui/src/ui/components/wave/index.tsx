import { trackTime } from "@slotform/ui-core/clock";
import type { Peaks } from "@slotform/ui-core/descriptors";
import { columns, seekKey } from "@slotform/ui-core/waveform";
import { fractionOf } from "@ui-sdk/core/number";
import { use, useMemo } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { Press } from "../button/press.tsx";
import { Icon } from "../icon/index.tsx";

const BARS = { tall: 96, low: 64 };

export interface WaveProps {
	/** What it moves through, for a screen reader. */
	label: string;
	/** How loud the sound is, from its start to its end. */
	peaks: Peaks;
	/** In seconds. */
	length: number;
	/** Where it plays, in seconds. */
	at: number;
	/** As high as a line of controls. */
	low?: boolean;
	onSeek: (at: number) => void;
}

/** A sound drawn as bars. A press or a key moves to another moment. */
export function Wave({ label, peaks, length, at, low, onSeek }: WaveProps) {
	const bars = useMemo(() => {
		const total = peaks.values.length / (peaks.paired ? 2 : 1);
		const { high, low: under } = columns(
			peaks,
			Math.min(total, low ? BARS.low : BARS.tall),
		);
		return Array.from(high, (value, index) =>
			Math.max(value, -(under[index] ?? 0)),
		);
	}, [peaks, low]);
	const range = { min: 0, max: length };
	const played = fractionOf(at, range);
	return (
		<div
			className={`relative flex min-w-0 flex-1 items-center gap-px rounded-lg has-focus-visible:outline-2 has-focus-visible:outline-stone ${low ? "h-9" : "h-24"}`}
		>
			{bars.map((bar, index) => (
				<span
					key={index}
					className={`min-w-0 flex-1 rounded-full ${(index + 0.5) / bars.length <= played ? "bg-ink" : "bg-ink-3/45"}`}
					style={{ height: `${Math.max(6, bar * 100)}%` }}
				/>
			))}
			<input
				type="range"
				aria-label={label}
				aria-valuetext={trackTime(at)}
				{...range}
				value={at}
				onChange={(event) => onSeek(event.target.valueAsNumber)}
				onKeyDown={(event) => {
					if (event.altKey || event.ctrlKey || event.metaKey) return;
					const to = seekKey(event.key, event.shiftKey, at, length);
					if (to === undefined) return;
					event.preventDefault();
					onSeek(to);
				}}
				className="absolute -top-1 left-0 h-[calc(100%+0.5rem)] w-full cursor-pointer opacity-0"
			/>
		</div>
	);
}

/** A sound with its button, its bars and its time. */
export function Recording({
	title,
	plays,
	onPlay,
	...sound
}: Omit<WaveProps, "label"> & {
	title: string;
	/** It is playing now. */
	plays: boolean;
	/** Hears `true` to play and `false` to pause. */
	onPlay: (plays: boolean) => unknown;
}) {
	const { labels } = use(UiLocale);
	const { at, length, low } = sound;
	const button = (
		<Press
			act={{
				label: plays ? labels.pause : labels.play,
				onAct: () => onPlay(!plays),
			}}
			named
			className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-ink transition *:fill-current hover:bg-pressed @min-[900px]/app:size-9"
		>
			<Icon name={plays ? "Pause" : "Play"} size="small" />
		</Press>
	);
	const wave = <Wave label={title} {...sound} />;
	const time = (
		<span className="shrink-0 text-ink-2 text-small tabular-nums">
			{labels.playback(trackTime(at), trackTime(length))}
		</span>
	);
	return low ? (
		<div className="flex items-center gap-3">
			{button}
			{wave}
			{time}
		</div>
	) : (
		<div className="grid gap-3">
			{wave}
			<div className="flex items-center gap-3">
				{button}
				<span className="min-w-0 flex-1 truncate text-body text-ink">
					{title}
				</span>
				{time}
			</div>
		</div>
	);
}
