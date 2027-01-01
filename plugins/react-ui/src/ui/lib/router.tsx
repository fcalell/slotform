import { useNavigation } from "@slotform/react/navigation";
import { Retained } from "@slotform/react/trail";
import type { IconName } from "@slotform/ui-core/descriptors";
import { createActs } from "@slotform/ui-core/react/acts";
import { useWords } from "@slotform/ui-core/react/words";
import {
	type AnyRouter,
	createLink,
	Outlet,
	type RegisteredRouter,
	useMatch,
	useMatches,
	useRouter,
} from "@tanstack/react-router";
import { renderElement } from "@ui-sdk/react/primitive";
import {
	type ComponentPropsWithRef,
	createContext,
	type ReactNode,
	use,
	useCallback,
	useLayoutEffect,
	useState,
} from "react";
import { Actions, Button, ButtonIcon } from "../components/button/index.tsx";
import { Pane, PlacesMenu } from "../components/pane/index.tsx";
import { Note } from "../components/row/index.tsx";
import { Gate, Panes } from "../components/shell/index.tsx";
import { type Anchor, type Destination, follow, Routing } from "./links.ts";
import { UiLocale } from "./locale.ts";
import { isRoute } from "./navigate.ts";
import { InPanes, Neighbours } from "./panes.ts";
import { dismiss, toast } from "./toast.ts";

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

const link = (anchor: Anchor, { href, onFollow }: Destination) => (
	<Link<RegisteredRouter, string, string>
		href={href}
		render={anchor}
		activeProps={{}}
		preload="intent"
		onClick={onFollow && follow(onFollow)}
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

type Presentation = "beside" | "replace" | "full";
type Layout = "balanced" | "progressive" | "master";

declare module "@tanstack/react-router" {
	interface StaticDataRouteOption {
		presentation?: Presentation;
	}
}

interface Tool {
	/** Accessible name of the tool. */
	label: string;
	/** Icon for bringing the tool forward. */
	icon: IconName;
	/** Accessible name for revealing the tool. */
	showLabel: string;
	/** Accessible name for closing a hidden tool. */
	closeLabel: string;
	/** Stop and release the tool. */
	onClose: () => void;
	/** Tool with its own close or cancel control. */
	content: ReactNode;
	/** Reserve the workspace for the tool until the current action completes. */
	exclusive?: boolean;
}

interface WorkspaceProps {
	/** How the visible columns share space. Defaults to balanced. */
	layout?: Layout;
	/** Maximum simultaneous destination columns, excluding temporary tools. */
	maxPanes: number;
	/** A temporary companion to the active work, never part of its address. */
	tool?: Tool;
	/** Cover the row with an exclusive activity without leaving the current page. */
	cover?: ReactNode;
	/** Keep the current activity reachable and disable tool switching. */
	locked?: boolean;
	/** Place temporary tool controls in the workspace header. */
	header?: (controls: ReactNode) => ReactNode;
}

interface FilePages {
	/** The outlet beneath the common parent of the workspace pages. */
	children: ReactNode;
}

interface TrailPages<Step> {
	/** Scoped pages from a wildcard destination's useTrail. */
	trail: readonly {
		href: string;
		step: Step | undefined;
		content: ReactNode;
	}[];
	/** Choose how a step appears, counting from the first step after the place. */
	presentation: (step: Step, index: number) => Presentation;
}

type Level = {
	id: string;
	index: number;
	href: string;
	presentation: Presentation;
};

const roles = ["narrow", "standard", "wide", "tool"] as const;
type Role = (typeof roles)[number];
type Space = Record<Role, number> & { width: number; gap: number };

function columns(levels: readonly Level[]) {
	const row: Level[] = [];
	for (const level of levels) {
		if (level.presentation === "full") row.length = 0;
		else if (
			level.presentation === "replace" ||
			row.at(-1)?.href === level.href
		)
			row.pop();
		row.push(level);
	}
	return row;
}

function role(layout: Layout, index: number, count: number): Role {
	if (layout === "balanced") return "standard";
	if (layout === "master") return index === 0 ? "wide" : "standard";
	if (index === count - 1) return "wide";
	return index === count - 2 ? "standard" : "narrow";
}

const shares = {
	narrow: "var(--pane-share)",
	standard: "var(--pane-secondary-share)",
	wide: "var(--pane-primary-share)",
	tool: "var(--pane-share)",
};

function fit(
	row: readonly Level[],
	layout: Layout,
	cap: number,
	space: Space | undefined,
	tool: boolean,
) {
	const visible = new Map<string, Role>();
	if (!space) {
		const last = row.at(-1);
		if (last && !tool) visible.set(last.id, "standard");
		return visible;
	}
	const room = space.width - (tool ? space.tool + space.gap : 0);
	for (let count = 1; count <= Math.min(row.length, cap); count++) {
		const candidates = row.slice(-count);
		const required = candidates.reduce(
			(sum, _, index) => sum + space[role(layout, index, count)],
			(count - 1) * space.gap,
		);
		if (required > room && (count > 1 || tool)) break;
		for (const [index, level] of candidates.entries())
			visible.set(level.id, role(layout, index, count));
	}
	return visible;
}

interface RowState {
	attach: (level: Level) => () => void;
	visible: Map<string, Role>;
	leaf?: string;
	parent?: Destination;
	close: boolean;
	solo: boolean;
}

const Row = createContext<RowState | null>(null);

function Surface({
	row,
	id,
	children,
}: {
	row: RowState;
	id: string;
	children: ReactNode;
}) {
	const size = row.visible.get(id);
	const leaf = row.leaf === id;
	const style =
		size && !row.solo
			? { minWidth: `var(--pane-${size})`, flexGrow: shares[size] }
			: undefined;
	return (
		<Retained shown={!!size} restoreFocus={leaf}>
			<div
				className="min-w-0 flex-1 basis-0 overflow-hidden bg-page @min-[900px]/app:rounded-3xl"
				style={style}
			>
				<Neighbours
					value={{
						hidden: !size,
						leaf,
						beside: leaf && row.close,
						exit: leaf ? row.parent : undefined,
					}}
				>
					<InPanes value={true}>{children}</InPanes>
				</Neighbours>
			</div>
		</Retained>
	);
}

/** Present this match in its own column and continue rendering its nested routes. */
export function WorkspacePage({ children }: { children: ReactNode }) {
	const row = use(Row);
	if (!row)
		throw new Error("WorkspacePage needs a Workspace above the outlet.");
	const { attach } = row;
	const router = useRouter();
	const match = useMatch({ strict: false });
	const { index, routeId, pathname, staticData } = match;
	const id = JSON.stringify([routeId, pathname]);
	const presentation = staticData.presentation ?? "beside";
	const href = pathname + router.options.stringifySearch(match._strictSearch);
	useLayoutEffect(
		() => attach({ id, index, href, presentation }),
		[attach, id, index, href, presentation],
	);
	return (
		<>
			<Surface row={row} id={id} key={id}>
				{children}
			</Surface>
			<Outlet />
		</>
	);
}

/** Arrange nested route pages or scoped wildcard steps in a responsive workspace. */
export function Workspace<Step>(
	props: WorkspaceProps & (FilePages | TrailPages<Step>),
) {
	const { layout = "balanced", maxPanes, tool, cover, locked, header } = props;
	if (!Number.isSafeInteger(maxPanes) || maxPanes < 1)
		throw new Error("A workspace needs a positive pane limit.");
	const navigation = useNavigation();
	const { labels } = use(UiLocale);
	const [pages, setPages] = useState<Level[]>([]);
	const attach = useCallback((level: Level) => {
		setPages((current) =>
			[...current, level].sort((a, b) => a.index - b.index),
		);
		return () =>
			setPages((current) => current.filter((item) => item !== level));
	}, []);
	const [space, setSpace] = useState<Space>();
	const measure = useCallback((row: HTMLDivElement | null) => {
		if (!row) return;
		const probes = row.firstElementChild;
		if (!probes) return;
		const [narrow, standard, wide, tool] = Array.from(probes.children);
		if (!narrow || !standard || !wide || !tool) return;
		const observer = new ResizeObserver(() => {
			const next = {
				width: row.getBoundingClientRect().width,
				gap: Number.parseFloat(getComputedStyle(row).columnGap),
				narrow: narrow.getBoundingClientRect().width,
				standard: standard.getBoundingClientRect().width,
				wide: wide.getBoundingClientRect().width,
				tool: tool.getBoundingClientRect().width,
			};
			if (next.width > 0) setSpace(next);
		});
		observer.observe(row);
		for (const probe of probes.children) observer.observe(probe);
		return () => observer.disconnect();
	}, []);
	const [preferPage, setPreferPage] = useState(false);
	if (!tool && preferPage) setPreferPage(false);
	const levels =
		"trail" in props
			? props.trail.map<Level>(({ href, step }, index) => ({
					id: href,
					href,
					index,
					presentation:
						step === undefined ? "beside" : props.presentation(step, index - 1),
				}))
			: pages;
	const leaf = levels.at(-1);
	const destination = useMatches({ select: (matches) => matches.at(-1) });
	const fallback =
		!("trail" in props) &&
		(destination?._notFound || destination?.index !== leaf?.index);
	const parent = levels.findLast((level) => level.href !== leaf?.href);
	const routed = columns(levels);
	const covered = !!cover || fallback;
	const available = covered || tool?.exclusive ? [] : routed;
	let showTool = !!tool && !covered;
	let visible = fit(available, layout, maxPanes, space, showTool);
	if (showTool && !tool?.exclusive && !visible.size && (preferPage || locked)) {
		showTool = false;
		visible = fit(available, layout, maxPanes, space, false);
	}
	const row: RowState = {
		attach,
		visible,
		leaf: leaf?.id,
		parent: parent && navigation.link(parent.href, { history: "return" }),
		close: !!parent && visible.has(parent.id),
		solo: visible.size === 1 && !showTool,
	};
	const switches = tool && !locked && !covered && !tool.exclusive;
	let controls: ReactNode;
	if (switches && !showTool)
		controls = (
			<>
				<ButtonIcon
					icon={tool.icon}
					label={tool.showLabel}
					onAct={() => setPreferPage(false)}
				/>
				<ButtonIcon icon="X" label={tool.closeLabel} onAct={tool.onClose} />
			</>
		);
	else if (switches && !visible.size)
		controls = (
			<ButtonIcon
				icon="ArrowLeft"
				label={labels.back}
				onAct={() => setPreferPage(true)}
			/>
		);
	const heading = header ? header(controls) : controls;
	const content =
		"trail" in props ? (
			props.trail.map(({ href, content }) => (
				<Surface key={href} row={row} id={href}>
					{content}
				</Surface>
			))
		) : (
			<div
				className={
					fallback
						? "min-w-0 flex-1 overflow-hidden bg-page @min-[900px]/app:rounded-3xl"
						: "contents"
				}
				hidden={fallback && !!cover}
			>
				<InPanes value={true}>{props.children}</InPanes>
			</div>
		);
	const toolStyle = visible.size
		? { minWidth: "var(--pane-tool)", flexGrow: shares.tool }
		: undefined;
	return (
		<div className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
			{heading}
			<div
				ref={measure}
				className="relative flex min-h-0 min-w-0 flex-1 gap-(--pane-gap)"
			>
				<div
					aria-hidden="true"
					className="invisible pointer-events-none absolute h-0 w-0 overflow-hidden"
				>
					{roles.map((size) => (
						<div key={size} style={{ width: `var(--pane-${size})` }} />
					))}
				</div>
				{tool && (
					<section
						aria-label={tool.label}
						hidden={!showTool}
						style={toolStyle}
						className="min-w-0 flex-1 basis-0 overflow-hidden bg-page @min-[900px]/app:rounded-3xl"
					>
						{tool.content}
					</section>
				)}
				<Row value={row}>{content}</Row>
				{cover && (
					<div className="min-w-0 flex-1 overflow-hidden bg-page @min-[900px]/app:rounded-3xl">
						{cover}
					</div>
				)}
			</div>
		</div>
	);
}

/** Bind React UI links and address readers to this router before mounting it. */
export function bindRouter(router: AnyRouter): void {
	const navigate = async (href: string) => {
		if (isRoute(href)) await router.navigate({ href });
		else location.assign(href);
	};
	const routing = {
		link,
		subscribe: (listener: () => void) =>
			router.subscribe("onResolved", listener),
		read: () => (router.state.resolvedLocation ?? router.state.location).href,
		navigate,
		useAct: createActs({ toast, dismiss, open: navigate }).useAct,
	};
	const Wrap = router.options.InnerWrap;
	router.update({
		defaultNotFoundComponent: NotFound,
		InnerWrap: ({ children }: { children: ReactNode }) => (
			<Routing value={routing}>
				{Wrap ? <Wrap>{children}</Wrap> : children}
			</Routing>
		),
	});
}
