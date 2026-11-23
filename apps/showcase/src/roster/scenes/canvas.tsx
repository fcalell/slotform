import { Canvas } from "@slotform/react-ui/components/canvas";
import { Pane } from "@slotform/react-ui/components/pane";
import { Sheet } from "@slotform/react-ui/components/sheet";
import { Shell } from "@slotform/react-ui/components/shell";
import type { CanvasNode, CanvasPoint } from "@slotform/ui-core/descriptors";
import { useWords } from "@slotform/ui-core/react/words";
import type { SpacingRole } from "@slotform/ui-core/tokens";
import { useEffect, useRef, useState } from "react";
import type { ShowcaseScene } from "../class-sets.ts";
import {
	ANSWERS_THREE,
	ANSWERS_TWO,
	CROWDED,
	ENTRY,
	ENTRY_RUN,
	type Graph,
	HOLLOW,
	HOLLOW_ALONE,
	HOLLOW_PLACED,
	JOURNEY,
	LONG,
	LOOPS,
	OFF,
	ROLES,
	ROLES_MARKED,
	ROLES_OFF,
	ROLES_RUN,
	RUN,
	SCENARIO,
	SECTIONS,
	STATUSES,
	SYSTEMS,
	WARNING,
	WELCOME_NOTE,
	WORKFLOW,
} from "../graphs.ts";
import { meets, onceStanding } from "../judge.ts";
import { endedAt, waiting } from "../waiting.ts";
import { Stage } from "./overlay-stage.tsx";

// A spacing role in pixels at the density in force, read off the root's token
// as the canvas places its graph by it.
const spacing = (role: SpacingRole): number =>
	Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(
			`--spacing-${role}`,
		),
	);

// The canvas fills its region and has no height of its own. It stands on the
// page's ground, `surface`, as it does on a Shell column or a Gate, so it steps
// off what surrounds it: a scene paints `canvas`, the canvas's own ground.
const STAGE = "flex flex-col h-[40rem] w-[56rem] max-w-full bg-surface p-page";
// A pane narrower than the journey and shorter than it: a phone's, where the
// zoom stack keeps the corner of the waiting shape.
const NARROW_STAGE =
	"flex flex-col h-[24rem] w-[28rem] max-w-full bg-surface p-page";

// The narrow pane after a Pane opens beside it, or the window narrows.
const NARROWER_STAGE =
	"flex flex-col h-[20rem] w-[22rem] max-w-full bg-surface p-page";

// A pane beside a record at a laptop's width, and a round trip through the wide
// stage back to it (the window widened and narrowed again).
const BESIDE_STAGE =
	"flex flex-col h-[50rem] w-[26rem] max-w-full bg-surface p-page";
const ROUND_TRIP = [STAGE, BESIDE_STAGE];

// The state scenes' stages. A canvas opens at scale 1 and shows a graph whole
// only when its pane is as tall as the drawing, which the layout decides after
// the scene renders, so a stage is sized to the drawing measured in the touch
// density (the taller): the workflow is 1258 px and the journey 814 px, each
// plus the pane's inset on both sides.
const WORKFLOW_STAGE =
	"flex flex-col h-[86rem] w-[56rem] max-w-full bg-surface p-page";
const JOURNEY_STAGE =
	"flex flex-col h-[58rem] w-[56rem] max-w-full bg-surface p-page";
// A pane the width of a half-width Pane beside a list: a wide graph opens
// fitted in it.
const ENTRY_STAGE =
	"flex flex-col h-[40rem] w-[42rem] max-w-full bg-surface p-page";
// The role scenes' stage: the roles graph's five layers at scale 1, in either density.
const ROLES_STAGE =
	"flex flex-col h-[52rem] w-[56rem] max-w-full bg-surface p-page";
// A canvas opens at the text floor (scale 1), so a stage is as tall as the
// drawing at scale 1 plus the zoom stack under it: a lone group (touch, the
// taller) with the page insets, a `pair` of air and the stack.
const ALONE_STAGE =
	"flex flex-col h-[22rem] w-[56rem] max-w-full bg-surface p-page";
// The placed loop's: its two positioned nodes, the row of empty groups below
// and the stack under the row's first group.
const PLACED_STAGE =
	"flex flex-col h-[44rem] w-[56rem] max-w-full bg-surface p-page";
// A phone's pane and a half-width pane's: the welcome note's two exits side by
// side (about 500 px) cannot stand in either at the text floor.
const PHONE_STAGE =
	"flex flex-col h-[40rem] w-[20rem] max-w-full bg-surface p-page";
const HALF_STAGE =
	"flex flex-col h-[40rem] w-[30rem] max-w-full bg-surface p-page";
// A pane a pair wider than the welcome note's cards: it opens at its words.
const WORDS_STAGE =
	"flex flex-col h-[40rem] w-[36rem] max-w-full bg-surface p-page";
// The overview's: a pane the workflow fits at about two thirds, between the
// overview floor and the full node, in either density.
const OVERVIEW_STAGE =
	"flex flex-col h-[60rem] w-[56rem] max-w-full bg-surface p-page";

// Read-only but for the selection, which a click or Escape moves.
function Selectable({
	label,
	graph,
	stage,
	first,
}: {
	label: string;
	graph: Graph;
	stage: string;
	first?: string;
}) {
	const [selected, select] = useState(first);
	return (
		<div className={stage}>
			<Canvas
				label={label}
				nodes={graph.nodes}
				edges={graph.edges}
				groups={graph.groups}
				path={graph.path}
				selected={selected}
				onSelect={(id) => select(id ?? undefined)}
			/>
		</div>
	);
}

// Whether a canvas shows its graph: its layout is set (the region is no longer
// `aria-busy`, which holds while the graph is measured and laid out, and the
// zoom stack is the waiting shape's inert copy) and the layer has faded in. The
// region itself is never transparent, so its own opacity says nothing: a scene
// that acts on it then acts on a canvas that has not opened yet, and the opening
// view lands over what it did.
function shows(region: Element): boolean {
	if (region.hasAttribute("aria-busy")) return false;
	const layer = region.querySelector("[data-layer]");
	return layer !== null && getComputedStyle(layer).opacity === "1";
}

// Pans the layer by a plain wheel until its drawn parts (every glyph and frame)
// stand about the middle of the pane.
function centre(region: Element) {
	const parts = region.querySelectorAll(
		"[data-layer] > div:not([data-group]) > button, [data-group]",
	);
	const pane = region.getBoundingClientRect();
	const boxes = [...parts].map((part) => part.getBoundingClientRect());
	if (boxes.length === 0) return;
	const middle = {
		x:
			(Math.min(...boxes.map((box) => box.left)) +
				Math.max(...boxes.map((box) => box.right))) /
			2,
		y:
			(Math.min(...boxes.map((box) => box.top)) +
				Math.max(...boxes.map((box) => box.bottom))) /
			2,
	};
	region.dispatchEvent(
		new WheelEvent("wheel", {
			deltaX: middle.x - (pane.left + pane.width / 2),
			deltaY: middle.y - (pane.top + pane.height / 2),
			bubbles: true,
			cancelable: true,
		}),
	);
}

// A graph zoomed out from the scale a fit opens at: `out` presses of Zoom out,
// which for the workflow in `STAGE` (`ALL`) reach the overview floor and under
// it, so every node is its glyph alone, and in `OVERVIEW_STAGE` (`NAMED`) stop
// between that and the full node, so every glyph carries its name. The canvas
// has no prop for a zoom, so the scene presses the button once the layout shows.
const ALL = 20;
const NAMED = 3;
// How many frames a zoom stands still before it has landed.
const LANDED = 20;
function Overview({
	graph,
	first,
	stage = STAGE,
	out = ALL,
	judge,
}: {
	graph: Graph;
	first?: string;
	stage?: string;
	out?: number;
	// What the zoomed canvas is judged by once it has landed: the faults it logs.
	judge?: { label: string; faults: (region: Element) => string[] };
}) {
	const host = useRef<HTMLDivElement>(null);
	const words = useWords();
	useEffect(() => {
		let scene = 0;
		// A wheel takes the view over and ends a travel where it got to, so the
		// pan waits for the zoom to land: the layer under the text floor and still.
		const landed = (region: Element, still: number, was: string) => {
			const now =
				region.querySelector<HTMLElement>("[data-layer]")?.style.transform ??
				"";
			const held = now === was ? still + 1 : 0;
			if (held >= LANDED && !now.endsWith("scale(1)")) {
				centre(region);
				// The heads follow the view a frame later.
				if (judge)
					scene = requestAnimationFrame(() => {
						scene = requestAnimationFrame(() => {
							for (const fault of judge.faults(region))
								console.error(`${judge.label}: ${fault}`);
						});
					});
				return;
			}
			scene = requestAnimationFrame(() => landed(region, held, now));
		};
		const stop = onceOpen(host.current, (region) => {
			const button = region.querySelector<HTMLElement>(
				`button[aria-label="${words.zoomOut}"]`,
			);
			for (let press = 0; press < out; press++) button?.click();
			// The zoom travels on `base`; the graph is then panned to the middle of
			// the pane, as the reader would, so the whole of it is in view.
			scene = requestAnimationFrame(() => landed(region, 0, ""));
		});
		return () => {
			stop();
			cancelAnimationFrame(scene);
		};
	}, [words.zoomOut, out, judge]);
	return (
		<div ref={host}>
			<Selectable label="Workflow" graph={graph} stage={stage} first={first} />
		</div>
	);
}

// A graph edited once the canvas shows it, as a consumer's edit changes it:
// `after` takes the place of `before`, and the layout runs again on it, and
// again once a node it made taller is measured. The canvas has no prop for an
// edit, so the scene makes it once the layout shows.
function Edited({
	label,
	before,
	after,
	stage,
}: {
	label: string;
	before: Graph;
	after: Graph;
	stage: string;
}) {
	const host = useRef<HTMLDivElement>(null);
	const [graph, setGraph] = useState(before);
	useEffect(() => onceOpen(host.current, () => setGraph(after)), [after]);
	return (
		<div ref={host}>
			<Selectable label={label} graph={graph} stage={stage} />
		</div>
	);
}

// The scenes below judge their canvas's own edges and log an error where it
// breaks: how many frames they wait for the canvas to show, and then to settle.
const SHOW_WAIT = 240;
const OPEN_SETTLE = 30;
const SWAP_WAIT = 90;
const NODES = "[data-layer] button[data-focus]:not([aria-hidden=true])";

// The scale a layer's transform draws at.
const scaleOf = (transform: string) => /scale\(([^)]+)\)/.exec(transform)?.[1];

// What of a node shows: its glyph's box where it is a glyph, else its card.
function drawn(node: HTMLElement): DOMRect {
	return (node.querySelector("[data-shape]") ?? node).getBoundingClientRect();
}

// The faults of a canvas's opening view: plugins/react-ui/guide/canvas-opening.md.
// A node wholly out of the pane is the viewer's to pan to. A view panned to a
// chosen node (`far: false`) may cut one at the pane's far side.
function openingFaults(region: Element, far = true): string[] {
	const pane = region.getBoundingClientRect();
	const stack = region
		.querySelector('[data-clear="left"]')
		?.getBoundingClientRect();
	const faults: string[] = [];
	for (const node of region.querySelectorAll<HTMLElement>(NODES)) {
		const box = drawn(node);
		if (box.width === 0) continue;
		const id = node.dataset.focus ?? "a node";
		const edges = far ? [pane.left, pane.right] : [pane.left];
		if (edges.some((edge) => box.left < edge - 1 && box.right > edge + 1))
			faults.push(`${id} is cut at the pane's side`);
		if (stack && meets(box, stack))
			faults.push(`${id} stands under the zoom stack`);
	}
	return faults;
}

// The faults of the group heads at rest: a head above the stack's rows, in a
// scene that stands whole in the pane, has the scene's whole width less its
// padding, so its words are cut only where the scene cannot hold them. A head in
// the stack's rows keeps its words clear of the stack, and one in a scene that
// runs off the pane's side keeps them in view: those stand past it.
function headFaults(region: Element): string[] {
	const pane = region.getBoundingClientRect();
	const stack = region
		.querySelector('[data-clear="left"]')
		?.getBoundingClientRect();
	const pad = spacing("pad");
	const faults: string[] = [];
	for (const group of region.querySelectorAll<HTMLElement>("[data-group]")) {
		const bar = group.firstElementChild;
		const words = bar?.firstElementChild;
		if (!(bar instanceof HTMLElement) || !(words instanceof HTMLElement))
			continue;
		const scene = group.getBoundingClientRect();
		const head = words.getBoundingClientRect();
		if (scene.left < pane.left || scene.right > pane.right) continue;
		if (stack && head.bottom > stack.top) continue;
		const space = bar.clientWidth - 2 * pad;
		if (words.scrollWidth > words.clientWidth && words.clientWidth < space - 1)
			faults.push(
				`the head "${words.textContent}" is cut at ${Math.round(words.clientWidth)} px of the scene's ${Math.round(space)}`,
			);
	}
	return faults;
}

const HEADS = { label: "Sections", faults: headFaults };

// Calls `done` once the canvas under `host` shows (its layout is set and it has
// faded in) and has stood still for a while, so its opening view is what is read.
function onceOpen(host: HTMLElement | null, done: (region: Element) => void) {
	return onceStanding(
		() => {
			const region = host?.querySelector("section");
			return region && shows(region) ? region : undefined;
		},
		SHOW_WAIT,
		OPEN_SETTLE,
		done,
	);
}

// Where a graph that opened at its words stands across its pane: the same margin
// on both sides where none of its nodes stands in the zoom stack's rows, which
// the stack's column is kept clear of by the nodes that do.
function centreFaults(region: Element): string[] {
	const pane = region.getBoundingClientRect();
	const stack = region
		.querySelector('[data-clear="left"]')
		?.getBoundingClientRect();
	const boxes = [...region.querySelectorAll<HTMLElement>(NODES)]
		.map(drawn)
		.filter((box) => box.width > 0);
	if (
		boxes.length === 0 ||
		(stack && boxes.some((box) => box.bottom > stack.top))
	)
		return [];
	const left = Math.min(...boxes.map((box) => box.left)) - pane.left;
	const right = pane.right - Math.max(...boxes.map((box) => box.right));
	return Math.abs(left - right) > 2
		? [
				`stands off centre, ${Math.round(left)} px from the pane's start and ${Math.round(right)} px from its end`,
			]
		: [];
}

// A graph in a pane, and a canvas that judges how it opens (`openingFaults`);
// with `centred`, a graph at its words standing across the pane as well.
function Opened({
	label,
	graph,
	stage,
	centred = false,
}: {
	label: string;
	graph: Graph;
	stage: string;
	centred?: boolean;
}) {
	const host = useRef<HTMLDivElement>(null);
	useEffect(
		() =>
			onceOpen(host.current, (region) => {
				for (const fault of openingFaults(region))
					console.error(`${label} opens with ${fault}`);
				if (centred)
					for (const fault of centreFaults(region))
						console.error(`${label} ${fault}`);
			}),
		[label, centred],
	);
	return (
		<div ref={host}>
			<Selectable label={label} graph={graph} stage={stage} />
		</div>
	);
}

// A canvas given another set of nodes once it shows. Left as it opened, it opens
// again on the new set: every node of it stands in the pane. Panned by the
// viewer first (`panned`), it keeps the view the viewer left.
function Swapped({
	label,
	before,
	after,
	stage,
	panned = false,
}: {
	label: string;
	before: Graph;
	after: Graph;
	stage: string;
	panned?: boolean;
}) {
	const host = useRef<HTMLDivElement>(null);
	const [graph, setGraph] = useState(before);
	useEffect(() => {
		let scene = 0;
		let since = 0;
		const layer = () =>
			host.current?.querySelector<HTMLElement>("[data-layer]");
		// The new set is drawn, and has stood while the layout ran and the view
		// opened on it.
		const watch = (view: string) => {
			const region = host.current?.querySelector("section");
			const count = region?.querySelectorAll(NODES).length;
			since = count === after.nodes.length ? since + 1 : 0;
			if (region && since >= SWAP_WAIT) {
				if (panned) {
					// The new set's lowest zoom may sit over the scale the viewer left
					// (`limit`), and the view then lands at the lowest at once: that is
					// the canvas's own move, not an opening.
					const now = layer()?.style.transform ?? "";
					if (scaleOf(now) === scaleOf(view) && now !== view)
						console.error(
							`${label}: a canvas the viewer moved opened again on its new nodes`,
						);
				} else {
					for (const fault of openingFaults(region))
						console.error(`${label}: after its nodes changed, ${fault}`);
				}
				return;
			}
			scene = requestAnimationFrame(() => watch(view));
		};
		const stop = onceOpen(host.current, (region) => {
			// The viewer's pan: a plain wheel.
			if (panned)
				region.dispatchEvent(
					new WheelEvent("wheel", {
						deltaX: 48,
						deltaY: 0,
						bubbles: true,
						cancelable: true,
					}),
				);
			const view = layer()?.style.transform ?? "";
			setGraph(after);
			scene = requestAnimationFrame(() => watch(view));
		});
		return () => {
			stop();
			cancelAnimationFrame(scene);
		};
	}, [label, after, panned]);
	return (
		<div ref={host}>
			<Selectable label={label} graph={graph} stage={stage} />
		</div>
	);
}

// The faults of a chosen node's place in the view: it stands whole in the pane
// and clear of the zoom stack; with `centred`, on the middle of the room the
// controls leave too (the opening view puts a chosen node there when the fit
// leaves it out).
function chosenFaults(region: Element, id: string, centred: boolean): string[] {
	const node = [...region.querySelectorAll<HTMLElement>(NODES)].find(
		(one) => one.dataset.focus === id,
	);
	if (!node) return [`${id} is not drawn`];
	const pane = region.getBoundingClientRect();
	const stack = region
		.querySelector('[data-clear="left"]')
		?.getBoundingClientRect();
	const box = drawn(node);
	const faults: string[] = [];
	if (
		box.left < pane.left ||
		box.right > pane.right ||
		box.top < pane.top ||
		box.bottom > pane.bottom
	)
		faults.push(`${id} is out of the pane`);
	if (stack && meets(box, stack))
		faults.push(`${id} stands under the zoom stack`);
	if (centred) {
		// The middle of the room the controls leave: past the zoom stack's column,
		// inside the page's inset.
		const inset = spacing("page");
		const start = Math.max(
			inset,
			stack ? stack.right - pane.left + spacing("gap") : 0,
		);
		const across =
			box.left + box.width / 2 - pane.left - (start + pane.width - inset) / 2;
		const down = box.top + box.height / 2 - (pane.top + pane.height / 2);
		if (Math.abs(across) > 2 || Math.abs(down) > 2)
			faults.push(
				`${id} stands ${Math.round(across)} px across and ${Math.round(down)} px down from the middle of the room the controls leave`,
			);
	}
	return faults;
}

// A graph with a node chosen as the canvas mounts: the view opens with that
// node in it, on the pane's middle where the opening view leaves it out
// (`opensWhole`: the graph opens whole, the chosen node with it). Once it
// shows, the pane is resized through `resizes` (as a Pane beside it opens or
// closes): the chosen node stays in view at the scale the view had, and no
// other node is cut at the pane's start or stands under the zoom stack, unless
// no pan holds that and the chosen node's place wins, which the region says
// (`data-place-wins`) where `wins`, and only there.
function Chosen({
	label,
	graph,
	stage,
	resizes,
	id,
	opensWhole = false,
	wins = false,
}: {
	label: string;
	graph: Graph;
	stage: string;
	resizes: readonly string[];
	id: string;
	opensWhole?: boolean;
	wins?: boolean;
}) {
	const host = useRef<HTMLDivElement>(null);
	const [step, setStep] = useState(0);
	useEffect(() => {
		const aside = (done: (region: Element) => void) =>
			onceOpen(host.current, done);
		let stop = aside((region) => {
			const opened = opensWhole
				? [...openingFaults(region), ...chosenFaults(region, id, false)]
				: chosenFaults(region, id, true);
			for (const fault of opened) console.error(`${label} opens with ${fault}`);
			const resize = (index: number) => {
				setStep(index + 1);
				stop = aside((again) => {
					if (index + 1 < resizes.length) {
						resize(index + 1);
						return;
					}
					const won = again.hasAttribute("data-place-wins");
					const faults = [
						...chosenFaults(again, id, false),
						...(won ? [] : openingFaults(again, false)),
						...(won === wins
							? []
							: [won ? "its place won" : "its place did not win"]),
					];
					for (const fault of faults)
						console.error(`${label}, resized: ${fault}`);
				});
			};
			resize(0);
		});
		return () => {
			stop();
		};
	}, [label, id, opensWhole, wins, resizes]);
	return (
		<div ref={host}>
			<div className={resizes[step - 1] ?? stage}>
				<Canvas
					label={label}
					nodes={graph.nodes}
					edges={graph.edges}
					groups={graph.groups}
					path={graph.path}
					selected={id}
					onSelect={() => {}}
				/>
			</div>
		</div>
	);
}

// Frames a canvas stands hidden (no room) before it is drawn.
const HIDDEN_WAIT = 60;

// A canvas mounted in a pane that is not drawn (a Pane hidden at a phone's
// width), its node chosen, then drawn in the wide stage: it opens nothing while
// it has no room, and opens on its first room in the view a canvas opened
// there at once draws, beside it.
function Unhidden({
	label,
	graph,
	id,
}: {
	label: string;
	graph: Graph;
	id: string;
}) {
	const twin = useRef<HTMLDivElement>(null);
	const host = useRef<HTMLDivElement>(null);
	const [shown, setShown] = useState(false);
	useEffect(() => {
		let frames = 0;
		let frame = 0;
		let stop = () => {};
		const wait = () => {
			if (++frames < HIDDEN_WAIT) {
				frame = requestAnimationFrame(wait);
				return;
			}
			setShown(true);
			stop = onceOpen(host.current, (region) => {
				const transform = (root: ParentNode | null) =>
					root?.querySelector<HTMLElement>("[data-layer]")?.style.transform;
				const direct = transform(twin.current);
				const opened = transform(region);
				const faults = chosenFaults(region, id, false);
				if (opened !== direct)
					faults.push(
						`its view is ${opened}, where one opened in its room is ${direct}`,
					);
				for (const fault of faults) console.error(`${label}, drawn: ${fault}`);
			});
		};
		frame = requestAnimationFrame(wait);
		return () => {
			cancelAnimationFrame(frame);
			stop();
		};
	}, [label, id]);
	const canvas = (name: string) => (
		<Canvas
			label={name}
			nodes={graph.nodes}
			edges={graph.edges}
			groups={graph.groups}
			path={graph.path}
			selected={id}
			onSelect={() => {}}
		/>
	);
	return (
		<>
			<div ref={twin} className={STAGE}>
				{canvas(`${label}, opened at once`)}
			</div>
			<div ref={host} className={shown ? STAGE : "hidden"}>
				{canvas(label)}
			</div>
		</>
	);
}

// The layer's horizontal translate.
const translateOf = (layer: HTMLElement) =>
	Number(/translate\(([^p]+)px/.exec(layer.style.transform)?.[1] ?? Number.NaN);

// Frames a step of the moved scene waits for the canvas to draw what it did.
const STEP_WAIT = 6;
// Frames the pointer is held at the pane's edge.
const EDGE_HOLD = 20;

// A canvas that moves its nodes (`onMove` and no `onSelect`), judged as a
// viewer moves one. Its first node is a focusable button: an arrow moves it a
// step and Shift and an arrow four steps, each reported at whole pixels. Its
// card dragged to the pane's start and held there pans the view toward that
// edge, the card staying under the pointer, and the drop is reported at whole
// pixels left of where it stood, after which the view stands still.
function Moved() {
	const label = "Moved";
	const host = useRef<HTMLDivElement>(null);
	const [places, setPlaces] = useState(() => new Map<string, CanvasPoint>());
	const reported = useRef(new Map<string, CanvasPoint>());
	const onMove = (id: string, position: CanvasPoint) => {
		reported.current.set(id, position);
		setPlaces((last) => new Map(last).set(id, position));
	};
	useEffect(() => {
		let scene = 0;
		const later = (frames: number, then: () => void) => {
			scene = requestAnimationFrame(() =>
				frames > 1 ? later(frames - 1, then) : then(),
			);
		};
		const fault = (text: string) => console.error(`${label}: ${text}`);
		const whole = (point: CanvasPoint | undefined): point is CanvasPoint =>
			point !== undefined &&
			Number.isInteger(point.x) &&
			Number.isInteger(point.y);
		const stop = onceOpen(host.current, (region) => {
			const card = region.querySelector<HTMLElement>(
				"[data-layer] button[data-node]:not([aria-hidden=true])",
			);
			const layer = region.querySelector<HTMLElement>("[data-layer]");
			const id = card?.dataset.node;
			if (!card || !layer || !id) {
				fault("a node it can move is no focusable button");
				return;
			}
			// The card dragged from its middle to the pane's start and held there.
			const drag = (before: CanvasPoint) => {
				const box = card.getBoundingClientRect();
				const from = {
					clientX: box.left + box.width / 2,
					clientY: box.top + box.height / 2,
				};
				const to = {
					clientX: region.getBoundingClientRect().left + 2,
					clientY: from.clientY,
				};
				const pointer = (type: string, at: typeof from) =>
					card.dispatchEvent(
						new PointerEvent(type, {
							...at,
							pointerId: 1,
							pointerType: "mouse",
							bubbles: true,
						}),
					);
				const panned = translateOf(layer);
				pointer("pointerdown", from);
				pointer("pointermove", to);
				later(EDGE_HOLD, () => {
					if (!(translateOf(layer) > panned))
						fault("a node held at the pane's start does not pan the view");
					const held = card.getBoundingClientRect();
					if (held.left > to.clientX || held.right < to.clientX)
						fault("the held node is left behind as the view pans");
					pointer("pointerup", to);
					const dropped = translateOf(layer);
					later(STEP_WAIT, () => {
						const moved = reported.current.get(id);
						if (!whole(moved) || moved.x >= before.x)
							fault(
								"a drop past the pane's start is not reported, whole, left of where it stood",
							);
						if (translateOf(layer) !== dropped)
							fault("the view pans on after the drop");
					});
				});
			};
			const key = (name: string, shiftKey = false) =>
				card.dispatchEvent(
					new KeyboardEvent("keydown", { key: name, shiftKey, bubbles: true }),
				);
			card.focus();
			key("ArrowRight");
			later(STEP_WAIT, () => {
				const first = reported.current.get(id);
				key("ArrowRight", true);
				later(STEP_WAIT, () => {
					const second = reported.current.get(id);
					key("ArrowRight");
					later(STEP_WAIT, () => {
						const third = reported.current.get(id);
						if (!whole(first) || !whole(second) || !whole(third)) {
							fault(
								"an arrow on a focused node reports no move at whole pixels",
							);
							return;
						}
						const step = third.x - second.x;
						if (step <= 0 || second.x - first.x !== 4 * step)
							fault(
								`Shift and an arrow move ${second.x - first.x} px, not four arrows' ${4 * step} px`,
							);
						drag(third);
					});
				});
			});
		});
		return () => {
			stop();
			cancelAnimationFrame(scene);
		};
	}, [label]);
	const nodes = CROWDED.nodes.map((node) => ({
		...node,
		position: places.get(node.id) ?? node.position,
	}));
	return (
		<div ref={host}>
			<div className={NARROW_STAGE}>
				<Canvas
					label={label}
					nodes={nodes}
					edges={CROWDED.edges}
					onMove={onMove}
				/>
			</div>
		</div>
	);
}

// A canvas in a Shell's Pane with a sheet open over it, as a step's sheet opens
// in the app: the graph stands behind the scrim, drawn, never the bare ground.
function UnderSheet() {
	return (
		<Stage contain>
			<Shell
				places={[{ label: "Flow", icon: "Workflow", route: location.pathname }]}
			>
				<Pane fill>
					<Canvas
						label="Behind a sheet"
						nodes={WORKFLOW.nodes}
						edges={WORKFLOW.edges}
						groups={WORKFLOW.groups}
					/>
				</Pane>
				<Sheet
					open
					onClose={() => {}}
					title="What the workflow gains"
					description="Saving gives it these. Closing keeps the draft unsaved."
				>
					<p>Adds the command toolchain, free.</p>
				</Sheet>
			</Shell>
		</Stage>
	);
}

// What each class set draws: the class set is the tone or state its scene is there to
// judge, and the canvas draws every state its graph holds. The confirm node of
// the journey is selected in the `selected` scene of the first.
// Nodes that never arrive: a canvas given them stays painted.
const waitingNodes = waiting.at((): readonly CanvasNode[] => []);

// The last part of a class set's name: the tone or state its scene judges.
const toneOf = (name: string) => name.slice(name.lastIndexOf(".") + 1);
const ROLES_BY_TONE: Record<string, Graph> = {
	off: ROLES_OFF,
	dimmed: ROLES_RUN,
};
const WORKFLOW_BY_TONE: Record<string, Graph> = { off: OFF, dimmed: RUN };

const DRAWN: Record<string, { label: string; graph: Graph }> = {
	"CANVAS_NODE.state.warning": { label: "Warning", graph: WARNING },
	"CANVAS_NODE_TEXT.tone.off": { label: "Off", graph: OFF },
	"STATUS_DOT.tone.active": { label: "Status", graph: STATUSES },
};

// The canvas draws in these class sets: the workflow at rest (the journey with its
// confirm node selected, and waiting), the workflow with its loop group at rest
// and selected, beside a loop with an empty body between two steps and alone, a warning, an off node, a status per
// state, a run over the workflow, a scenario over the journey, a gate given a
// third answer once it shows, two loops under a step fitted under the text
// floor, and the glyph a
// node is under the text floor, which is the workflow fitted: at rest, with its
// plan node selected, and with a warning; and its overview, the workflow, an off
// node and a run fitted to a pane where each glyph carries its node's name.
export function drawCanvas(scene: ShowcaseScene) {
	const { name } = scene.classSet;
	if (
		scene.state === "loading" ||
		scene.state === "empty" ||
		scene.state === "error"
	) {
		if (name !== "CANVAS_NODE.state.rest") return undefined;
		// The waiting shape is the ground painted with three node cards at a node's
		// measure, in the middle of the pane: whole in a pane as tall as the drawing
		// and in the narrow one (a phone's), where the stack keeps the corner.
		if (scene.state === "loading")
			return (
				<>
					<div className={STAGE}>
						<Canvas label="Workflow" nodes={waitingNodes} />
					</div>
					<div className={NARROW_STAGE}>
						<Canvas label="Workflow, narrow" nodes={waitingNodes} />
					</div>
				</>
			);
		// The nodes' read that answers none, fails or answers not found is the
		// canvas's own frame, which draws its form in its ground.
		return endedAt<CanvasNode>(scene.id, scene.state).map(
			({ title, items }) => (
				<div key={title} className={STAGE}>
					<Canvas label={`Workflow, ${title}`} nodes={items} />
				</div>
			),
		);
	}
	if (/^CANVAS_NODE(_INK)?\.(role|tone)\./.test(name)) {
		if (scene.state !== "rest") return undefined;
		const graph = ROLES_BY_TONE[toneOf(name)] ?? ROLES;
		return <Selectable label="Roles" graph={graph} stage={ROLES_STAGE} />;
	}
	if (/^CANVAS_NODE_GLYPH\.(role|tone)\./.test(name)) {
		if (scene.state !== "rest") return undefined;
		const graph = ROLES_BY_TONE[toneOf(name)] ?? ROLES;
		return <Overview graph={graph} stage={ROLES_STAGE} />;
	}
	if (name.startsWith("CANVAS_NODE_MARK.")) {
		if (scene.state !== "rest") return undefined;
		return <Overview graph={ROLES_MARKED} stage={ROLES_STAGE} />;
	}
	if (name.startsWith("CANVAS_NODE_GLYPH.state.")) {
		if (scene.state !== "rest") return undefined;
		const state = toneOf(name);
		return (
			<Overview
				graph={state === "warning" ? WARNING : WORKFLOW}
				first={state === "selected" ? "plan" : undefined}
			/>
		);
	}
	if (name.startsWith("CANVAS_NODE_NAME.tone.")) {
		if (scene.state !== "rest") return undefined;
		const graph = WORKFLOW_BY_TONE[toneOf(name)] ?? WORKFLOW;
		return <Overview graph={graph} stage={OVERVIEW_STAGE} out={NAMED} />;
	}
	if (name.startsWith("CANVAS_GROUP.state.")) {
		if (scene.state !== "rest") return undefined;
		const first = name.endsWith(".selected") ? "loop" : undefined;
		return (
			<>
				<Selectable
					label="Workflow"
					graph={WORKFLOW}
					stage={WORKFLOW_STAGE}
					first={first}
				/>
				<Selectable
					label="Hollow loop"
					graph={HOLLOW}
					stage={STAGE}
					first={first}
				/>
				<Selectable
					label="Placed loop"
					graph={HOLLOW_PLACED}
					stage={PLACED_STAGE}
					first={first}
				/>
				<Selectable
					label="Lone loop"
					graph={HOLLOW_ALONE}
					stage={ALONE_STAGE}
					first={first}
				/>
				<Overview graph={LOOPS} first={first ? "work" : undefined} />
				{/* Heads longer than their scenes, in a pane a phone's: each takes its scene's width. */}
				<Overview
					graph={SECTIONS}
					stage={PHONE_STAGE}
					first={first ? "architecture" : undefined}
					judge={HEADS}
				/>
			</>
		);
	}
	if (name === "CANVAS_NODE.state.rest") {
		if (scene.state === "selected")
			return (
				<Selectable
					label="Journey"
					graph={JOURNEY}
					stage={JOURNEY_STAGE}
					first="merge"
				/>
			);
		return (
			<>
				<Selectable label="Workflow" graph={WORKFLOW} stage={WORKFLOW_STAGE} />
				<Edited
					label="Answers"
					before={ANSWERS_TWO}
					after={ANSWERS_THREE}
					stage={ROLES_STAGE}
				/>
				{/* A status is a badge under the title; a long line is plain text under it. */}
				<Selectable label="Crowded" graph={CROWDED} stage={NARROW_STAGE} />
				{/* A wide graph opens fitted in the pane it stands in, edge labels, the answer's arrow and its band's label in view. */}
				<Selectable label="Entry" graph={ENTRY} stage={ENTRY_STAGE} />
				{/* A graph wider than its pane opens as the overview with every glyph whole and clear of the zoom stack; from a pane a pair wider than its cards, at its words. Each judges its own opening. */}
				<Opened
					label="Welcome note, phone"
					graph={WELCOME_NOTE}
					stage={PHONE_STAGE}
				/>
				<Opened
					label="Welcome note, half width"
					graph={WELCOME_NOTE}
					stage={HALF_STAGE}
				/>
				<Opened
					label="Welcome note, words"
					graph={WELCOME_NOTE}
					stage={WORDS_STAGE}
					centred
				/>
				{/* A canvas given another set of nodes opens again on it, unless the viewer moved the view. */}
				<Swapped
					label="Swapped nodes"
					before={WORKFLOW}
					after={JOURNEY}
					stage={JOURNEY_STAGE}
				/>
				<Swapped
					label="Swapped nodes, panned"
					before={WORKFLOW}
					after={JOURNEY}
					stage={JOURNEY_STAGE}
					panned
				/>
				<Selectable label="Entry run" graph={ENTRY_RUN} stage={ENTRY_STAGE} />
				{/* A node far from the fitted view, chosen as the canvas mounts, opens in view on the pane's middle, and stays in view when its pane is resized. */}
				<Chosen
					label="Chosen far off"
					graph={LONG}
					stage={NARROW_STAGE}
					resizes={[NARROWER_STAGE]}
					id="step-8"
				/>
				{/* A wide graph open at its words with its last hand-off chosen, then a Pane opens beside it: the view keeps its words and pans to the hand-off, cutting no node at the pane's start and standing none under the zoom stack. */}
				<Chosen
					label="Chosen across"
					graph={ENTRY}
					stage={STAGE}
					resizes={[HALF_STAGE]}
					id="billing"
					opensWhole
				/>
				{/* A map of systems in a pane beside a record, its CRM chosen, the pane widened and narrowed again: no pan holds the CRM with every other node whole at the pane's start and clear of the zoom stack, so the CRM's place wins and the region says so. */}
				<Chosen
					label="Chosen, place wins"
					graph={SYSTEMS}
					stage={BESIDE_STAGE}
					resizes={ROUND_TRIP}
					id="crm"
					wins
				/>
				{/* The same map mounted in a pane that is not drawn, then drawn in the wide stage: it opens on its first room as a canvas opened there at once does. */}
				<Unhidden label="Unhidden" graph={SYSTEMS} id="crm" />
				{/* A canvas that moves its nodes: an arrow moves a focused node, and a node held at the pane's edge pans the view. It judges both. */}
				<Moved />
				<UnderSheet />
			</>
		);
	}
	if (name === "CANVAS_NODE_TEXT.tone.dimmed")
		return scene.state === "selected" ? (
			<Selectable label="Scenario" graph={SCENARIO} stage={JOURNEY_STAGE} />
		) : (
			<Selectable label="Run" graph={RUN} stage={WORKFLOW_STAGE} />
		);
	const drawn = DRAWN[name];
	if (!drawn || scene.state !== "rest") return undefined;
	return (
		<Selectable
			label={drawn.label}
			graph={drawn.graph}
			stage={WORKFLOW_STAGE}
		/>
	);
}
