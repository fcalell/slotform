import type { ReactNode } from "react";
import { use } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { ButtonText } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";
import { ControlRow, Group } from "../row/index.tsx";

const WIDTHS = ["w-3/5", "w-2/5", "w-1/2", "w-1/3", "w-3/5", "w-2/5"];

function Blank({ className }: { className: string }) {
	return (
		<span aria-hidden className={`block rounded-md bg-pressed ${className}`} />
	);
}

/** What stands in place of a page while it loads. It shows after a moment, so a fast answer never flickers. */
export function Loading({ children }: { children: ReactNode }) {
	const { labels } = use(UiLocale);
	return (
		<div
			role="status"
			aria-label={labels.loading}
			className="late loading-stack grid grid-cols-1"
		>
			{children}
		</div>
	);
}

/** Grey rows, as high as the rows that come. */
export function LoadingRows({
	title,
	rows,
}: {
	title?: string;
	/** Up to 6. */
	rows: number;
}) {
	return (
		<Group title={title}>
			{WIDTHS.slice(0, rows).map((width, index) => (
				<div
					key={index}
					data-loading-row
					className="flex h-(--row-height) items-center gap-3"
				>
					<Blank className="size-4.5 shrink-0 rounded-full!" />
					<span className="flex-1">
						<Blank className={`h-3.5 ${width}`} />
					</span>
					<Blank className="h-3 w-14" />
				</div>
			))}
		</Group>
	);
}

/** Grey lines, for text that comes. */
export function LoadingText() {
	return (
		<div className="grid gap-3 py-1">
			<Blank className="h-3.5 w-full" />
			<Blank className="h-3.5 w-11/12" />
			<Blank className="h-3.5 w-2/3" />
		</div>
	);
}

/** Grey messages, for a conversation that comes. */
export function LoadingTalk() {
	const { labels } = use(UiLocale);
	return (
		<div
			role="status"
			aria-label={labels.loading}
			className="late grid grid-cols-1 gap-(--message-gap)"
		>
			{["w-1/2", "w-2/3"].map((width) => (
				<div key={width} className="contents">
					<Blank className={`ml-auto h-11 rounded-2xl! ${width}`} />
					<div className="flex gap-3">
						<Blank className="size-4.5 shrink-0" />
						<div className="flex-1">
							<LoadingText />
						</div>
					</div>
				</div>
			))}
		</div>
	);
}

/** One part of a page that did not load, in the place of its rows. */
export function RowFailed({
	title,
	line,
	onRetry,
}: {
	/** What did not load. */
	title: string;
	line?: string;
	onRetry: () => unknown;
}) {
	const { labels } = use(UiLocale);
	return (
		<ControlRow
			icon={<Icon name="TriangleAlert" tone="failed" />}
			title={title}
			line={line}
		>
			<ButtonText label={labels.tryAgain} onAct={onRetry} />
		</ControlRow>
	);
}
