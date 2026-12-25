import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import {
	type ButtonAct,
	type ButtonFit,
	button,
	LINK_TARGET,
	link,
} from "@slotform/ui-core/roster/button";
import { buttonLabel } from "@slotform/ui-core/roster/shared";
import type { ReactNode } from "react";
import { follow } from "../../../lib/navigate.ts";
import { Icon } from "../icon/index.tsx";
import { BOX, LABEL, LOOK } from "./look.ts";

const KEEPS = "w-fit";
const GLYPH = "shrink-0";

export const TEXT_PRESS = {
	inline: "hover:decoration-transparent active:decoration-transparent",
	standalone: cn(
		LINK_TARGET,
		"inline-flex items-center w-fit underline decoration-transparent hover:decoration-current active:decoration-current",
	),
};

/** Where a link act goes: none when it is blocked, so its host draws it as an inert act. */
export function routeOf(act: { href?: string; blocked?: string }) {
	return act.blocked === undefined ? act.href : undefined;
}

/** An anchor to a route or an external URL. */
export function ButtonLink(props: {
	act?: ButtonAct;
	fit?: ButtonFit | "inline";
	icon?: IconName;
	label?: string;
	children?: ReactNode;
	href: string;
	/** `-1` where the act's host holds the tab stop (a tree's row). */
	tabIndex?: -1;
}) {
	const tab = props.tabIndex === undefined ? {} : { tabIndex: props.tabIndex };
	if (props.act === undefined) {
		const place = props.fit === "inline" ? "inline" : "standalone";
		return (
			<a
				href={props.href}
				onClick={follow}
				{...tab}
				className={cn(link({ fit: place }), TEXT_PRESS[place])}
			>
				{props.children ?? props.label}
			</a>
		);
	}
	const kind = props.act;
	return (
		<a
			href={props.href}
			onClick={follow}
			{...tab}
			className={cn(
				KEEPS,
				button({ act: kind, fit: props.fit === "inline" ? "body" : props.fit }),
				BOX,
				LOOK[kind].press,
			)}
		>
			{props.icon ? (
				<span className={GLYPH}>
					<Icon name={props.icon} fit="control" />
				</span>
			) : null}
			<span className={cn(buttonLabel({ act: kind }), LABEL)}>
				{props.children ?? props.label}
			</span>
		</a>
	);
}
