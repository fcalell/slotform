import { useWords } from "@slotform/ui-core/react/words";
import {
	type AnyRouter,
	createLink,
	type RegisteredRouter,
} from "@tanstack/react-router";
import { renderElement } from "@ui-sdk/react/primitive";
import { type ComponentPropsWithRef, type ReactNode, use } from "react";
import { Actions, Button } from "../components/button/index.tsx";
import { Pane, PlacesMenu } from "../components/pane/index.tsx";
import { Note } from "../components/row/index.tsx";
import { Gate, Panes } from "../components/shell/index.tsx";
import { type Anchor, RouteLink } from "./links.ts";
import { bindRouter as bindNavigation } from "./navigate.ts";
import { InPanes } from "./panes.ts";

const Link = createLink(function Host({
	render,
	"aria-current": _current,
	"data-status": _status,
	disabled: _disabled,
	...props
}: ComponentPropsWithRef<"a"> & {
	render: Anchor;
	"data-status"?: string;
	disabled?: boolean;
}) {
	return renderElement("a", props, render);
});

const link = (anchor: Anchor, href: string) => (
	<Link<RegisteredRouter, string, string>
		href={href}
		render={anchor}
		activeProps={{}}
		preload="intent"
	/>
);

function NotFound() {
	const words = useWords();
	const inShell = use(PlacesMenu) !== undefined;
	const inPanes = use(InPanes);
	const pane = (
		<Pane
			place
			name={words.notFound}
			foot={
				<Actions>
					<Button size="large" label={words.back} href="/" />
				</Actions>
			}
		>
			<Note icon="SearchX" title={words.notFound}>
				<p>{words.nowhere}</p>
			</Note>
		</Pane>
	);
	if (inPanes) return pane;
	return inShell ? <Panes front="left" left={pane} /> : <Gate>{pane}</Gate>;
}

export function bindRouter(router: AnyRouter): void {
	bindNavigation(router);
	const Wrap = router.options.InnerWrap;
	router.update({
		defaultNotFoundComponent: NotFound,
		InnerWrap: ({ children }: { children: ReactNode }) => (
			<RouteLink value={link}>
				{Wrap ? <Wrap>{children}</Wrap> : children}
			</RouteLink>
		),
	});
}
