import type { ReactNode } from "react";
import { follow } from "../../lib/navigate.ts";
import { IconButton, TextButton } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";
import { Progress } from "../progress/index.tsx";

export { attachedFrom as pickedFile } from "../../lib/picked.ts";

/** A file that goes with something the person writes. */
export interface FileItem {
	id: string;
	name: string;
	/** Its size in words. */
	fact: string;
	/** An address of the picture itself, for a file that is one. */
	src?: string;
	/** How far the upload is, from 0 to 1. */
	at?: number;
	/** Why it cannot go, in a few words. */
	wrong?: string;
	/** Uploads it again. */
	onRetry?: () => unknown;
}

/** A size in words, such as 1.2 MB. */
export const sizeInWords = (bytes: number): string =>
	bytes < 1_000_000
		? `${Math.max(1, Math.round(bytes / 1000))} KB`
		: `${(bytes / 1_000_000).toFixed(1)} MB`;

/** One file, with how far its upload is or why it cannot go. */
export function FileLine({
	file,
	onRemove,
}: {
	file: FileItem;
	onRemove?: () => void;
}) {
	const { name, fact, src, at, wrong, onRetry } = file;
	return (
		<div
			className={`flex min-h-11 items-center gap-3 pl-3 text-body ${onRemove ? "" : "pr-3"}`}
		>
			<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
				{wrong ? (
					<Icon name="TriangleAlert" tone="failed" />
				) : at === undefined ? (
					<Icon name={src ? "Image" : "FileText"} />
				) : (
					<Progress value={at} />
				)}
			</span>
			<span className="min-w-0 flex-1 truncate text-ink">{name}</span>
			<span
				className={`shrink-0 text-small tabular-nums ${wrong ? "text-failed-ink" : "text-ink-2"}`}
			>
				{wrong ??
					(at === undefined ? fact : `${Math.round(at * 100)}% of ${fact}`)}
			</span>
			{wrong && onRetry && (
				<span className="mr-3">
					<TextButton label="Try again" onAct={onRetry} />
				</span>
			)}
			{onRemove && (
				<IconButton
					icon="X"
					label={`Remove ${name}`}
					place="line"
					onAct={onRemove}
				/>
			)}
		</div>
	);
}

/** What covers a page while the person drags files over it. */
export function DropHere({
	title,
	limit,
}: {
	title: string;
	/** What can be dropped, in words. */
	limit: string;
}) {
	return (
		<div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 rounded-[inherit] bg-page/92 text-body text-ink">
			<Icon name="Upload" size="drop" />
			<p className="font-semibold">{title}</p>
			<p className="-mt-2 text-ink-2 text-small">{limit}</p>
		</div>
	);
}

/** A file that came with a message. */
export interface SentFile {
	id: string;
	name: string;
	/** The page that shows it. */
	href?: string;
	onOpen?: () => void;
	/** An address of the picture itself, for a file that is one. */
	src?: string;
}

function Around({
	file: { name, href, onOpen },
	named,
	className,
	children,
}: {
	file: SentFile;
	named?: boolean;
	className: string;
	children: ReactNode;
}) {
	const label = named ? `Open ${name}` : undefined;
	if (href !== undefined)
		return (
			<a href={href} aria-label={label} onClick={follow} className={className}>
				{children}
			</a>
		);
	if (onOpen)
		return (
			<button
				type="button"
				aria-label={label}
				onClick={onOpen}
				className={className}
			>
				{children}
			</button>
		);
	return <span className={className}>{children}</span>;
}

/** One file as a button with its name. */
export function FileButton({ file }: { file: SentFile }) {
	return (
		<Around
			file={file}
			className="flex h-11 max-w-full items-center gap-2.5 justify-self-start rounded-xl bg-surface px-3 font-semibold text-ink text-small hover:bg-pressed"
		>
			<span className="text-ink-2">
				<Icon name="FileText" />
			</span>
			<span className="truncate">{file.name}</span>
		</Around>
	);
}

const COLUMNS = [
	"",
	"grid-cols-[minmax(0,8rem)]",
	"grid-cols-[repeat(2,minmax(0,8rem))]",
];

/** Pictures side by side, up to three in a row. */
export function Pictures({ files }: { files: readonly SentFile[] }) {
	return (
		<div
			className={`grid gap-1.5 ${COLUMNS[files.length] ?? "grid-cols-[repeat(3,minmax(0,8rem))]"}`}
		>
			{files.map((file) => (
				<Around
					key={file.id}
					named
					file={file}
					className="overflow-hidden rounded-xl"
				>
					{file.src === undefined ? (
						<span
							role="img"
							aria-label={file.name}
							className="block aspect-square w-full rounded-xl bg-surface"
						/>
					) : (
						<img
							src={file.src}
							alt={file.name}
							className="block aspect-square w-full object-cover"
						/>
					)}
				</Around>
			))}
		</div>
	);
}

/** One picture as wide as the page. */
export function Picture({
	src,
	name,
	aspect,
}: {
	src: string;
	/** Says what it shows. */
	name: string;
	/** Its width divided by its height, which keeps its place while it loads. */
	aspect?: number;
}) {
	return (
		<img
			src={src}
			alt={name}
			className="block h-auto w-full rounded-xl bg-surface"
			style={aspect ? { aspectRatio: aspect } : undefined}
		/>
	);
}
