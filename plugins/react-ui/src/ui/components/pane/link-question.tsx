import { createContext, type ReactNode, use, useEffect, useState } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { Confirm } from "./confirm.tsx";

/** What is asked before a link of a text opens. */
export interface LinkQuestion {
	/** The question, in words. */
	text: string;
	/** Why it is asked, under the address. */
	note: string;
	/** Runs when the person opens the link. */
	onOpen?: () => unknown;
}

type Asked = LinkQuestion & {
	readonly href: string;
	readonly link: HTMLAnchorElement;
};

const Asking = createContext<((asked: Asked) => void) | undefined>(undefined);

export const useAskLink = () => use(Asking);

export const partsOf = (href: string) => {
	const url = URL.parse(href);
	if (!url) return undefined;
	const { protocol, host, pathname, search, hash, href: whole } = url;
	const place = protocol === "mailto:" ? pathname : host;
	if (!place) return undefined;
	const rest =
		protocol === "mailto:" ? `${search}${hash}` : `${pathname}${search}${hash}`;
	return {
		site: place.replace(/^www\./, ""),
		before: whole.slice(0, whole.length - rest.length - place.length),
		place,
		rest,
	};
};

function OpenLink({
	asked: { href, link, text, note, onOpen },
	onClose,
}: {
	asked: Asked;
	onClose: () => void;
}) {
	const { labels } = use(UiLocale);
	useEffect(() => {
		link.scrollIntoView({ block: "nearest" });
	}, [link]);
	const parts = partsOf(href);
	return (
		<Confirm
			text={text}
			act={{
				label: labels.open,
				onAct: () => {
					window.open(
						href,
						href.startsWith("mailto:") ? "_self" : "_blank",
						"noopener,noreferrer",
					);
					onClose();
					return onOpen?.();
				},
			}}
			onKeep={onClose}
		>
			<div className="grid max-h-32 gap-1 overflow-y-auto rounded-2xl bg-surface p-4">
				{parts && (
					<p className="wrap-anywhere font-semibold text-ink text-lead">
						{parts.site}
					</p>
				)}
				<p className="wrap-anywhere font-mono text-ink-2 text-small [word-spacing:0]">
					{parts ? (
						<>
							{parts.before}
							<b className="font-semibold text-ink">{parts.place}</b>
							{parts.rest}
						</>
					) : (
						href
					)}
				</p>
			</div>
			<p className="text-pretty text-ink-2 text-small">{note}</p>
		</Confirm>
	);
}

export function useLinkQuestion() {
	const [asked, setAsked] = useState<Asked>();
	const close = () => setAsked(undefined);
	return {
		close,
		question: asked && (
			<OpenLink key={asked.href} asked={asked} onClose={close} />
		),
		within: (children: ReactNode) => (
			<Asking value={setAsked}>{children}</Asking>
		),
	};
}
