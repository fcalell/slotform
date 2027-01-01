import type { ReactNode } from "react";
import { use } from "react";
import { useCopy } from "../../lib/copy.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Button, type ButtonProps } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";

function Box({ end, children }: { end: ReactNode; children: ReactNode }) {
	return (
		<div className="flex items-center gap-2 rounded-xl bg-surface py-1 pr-1 pl-3 text-body text-ink">
			<span className="min-w-0 flex-1">{children}</span>
			{end}
		</div>
	);
}

/** A value with an act at its end, such as a file that can be replaced. */
export function ActBox({
	act,
	children,
}: {
	act: ButtonProps;
	children: ReactNode;
}) {
	return (
		<Box
			end={
				<span className="contents @min-[900px]/app:*:h-9!">
					<Button {...act} />
				</span>
			}
		>
			{children}
		</Box>
	);
}

/** A text for somewhere else, such as a command or a key, with the button that copies it. */
export function CopyBox({
	label,
	text,
}: {
	/** What it is, in the middle of a sentence, such as "the key". */
	label: string;
	text: string;
}) {
	const { labels } = use(UiLocale);
	const [copied, copy] = useCopy();
	return (
		<Box
			end={
				<button
					type="button"
					aria-label={labels.copyItem(label)}
					onClick={() => copy(text)}
					className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-surface px-3 font-semibold text-body text-ink transition hover:bg-pressed active:scale-[0.98] @min-[900px]/app:h-9"
				>
					<Icon name={copied ? "Check" : "Copy"} />
					{copied ? labels.copied : labels.copy}
				</button>
			}
		>
			<code className="block break-all py-2 font-mono text-small [word-spacing:0]">
				{text}
			</code>
		</Box>
	);
}

/** The button at the foot of a pane that copies all that the pane shows, such as a list of codes. */
export function CopyButton({ label, text }: { label: string; text: string }) {
	const { labels } = use(UiLocale);
	const [copied, copy] = useCopy();
	return (
		<Button
			size="large"
			icon={copied ? "Check" : "Copy"}
			label={copied ? labels.copied : label}
			onAct={() => copy(text)}
		/>
	);
}
