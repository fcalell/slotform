import { cn } from "@slotform/ui-core/cn";
import { usePort } from "@slotform/ui-core/react/port";
import { useWindowMore } from "@slotform/ui-core/react/read";
import { useWords } from "@slotform/ui-core/react/words";
import { fetchesMore, type More, type Read } from "@slotform/ui-core/read";
import type { ReactNode } from "react";
import { useEffect, useRef } from "react";
import { ButtonBase } from "../components/button/base.tsx";
import { StateLine } from "./read.tsx";

const SHOW = "flex items-center pb-gap";
const INSET = "px-pad";
const HANG = "-mx-pad flex min-w-0 max-w-full";

interface MoreProps {
	read: Read<unknown>;
	empty: boolean;
	paint: () => ReactNode;
	inset?: boolean;
	scrolled?: boolean;
}

/** A collection's last row over a read that pages (a pages read, or a window read the collection does not size to its total): "Show more" while a next page remains (pressed by the viewer; a long windowed list loads it once its mounted rows reach the end), the painted rows `paint` draws while it loads, "Couldn't load more" with Retry when it failed. */
export function MoreRow(props: MoreProps) {
	return props.read.kind === "window" ? (
		<WindowMoreRow {...props} />
	) : (
		<PagesMoreRow {...props} />
	);
}

function PagesMoreRow(props: MoreProps) {
	return <MoreLine {...props} more={usePort().useNextPage(props.read)} />;
}

function WindowMoreRow(props: MoreProps) {
	return <MoreLine {...props} more={useWindowMore(props.read)} />;
}

function MoreLine(props: MoreProps & { more: More }) {
	const { more, empty, paint, inset, scrolled } = props;
	const words = useWords();
	const { next, fetching, failed } = more;
	const fetch = useRef(more.fetch);
	fetch.current = more.fetch;
	const fetches = fetchesMore(more, empty || scrolled === true);
	useEffect(() => {
		if (fetches) fetch.current();
	}, [fetches]);
	if (fetching || fetches) return paint();
	if (failed) {
		return (
			<div className={inset ? INSET : undefined}>
				<StateLine
					sentence={words.moreFailed}
					act={{ label: words.retry, onAct: more.fetch }}
				/>
			</div>
		);
	}
	if (!next) return null;
	return (
		<div className={cn(SHOW, inset && INSET)}>
			<div className={HANG}>
				<ButtonBase act="quiet" label={words.showMore} onAct={more.fetch} />
			</div>
		</div>
	);
}
