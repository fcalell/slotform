import { backEdges } from "@slotform/ui-core/canvas";
import type {
	CanvasEdge,
	CanvasGroup,
	CanvasNode,
	CanvasPoint,
} from "@slotform/ui-core/descriptors";
import type { ElkNode } from "elkjs/lib/elk-api.js";
import {
	type RefObject,
	useCallback,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { spacing } from "../../../lib/measure.ts";
import {
	type ElkInput,
	elkGraph,
	fromElk,
	type Gaps,
	graphKey,
	layerGap,
	wrapParts,
} from "./elk.ts";
import { glyphTier, routeSide } from "./floor.ts";
import {
	type Box,
	hasRoom,
	hollowRow,
	leftPads,
	type Routes,
	routeEdges,
	type Size,
} from "./geometry.ts";
import type { Opening } from "./open.ts";
import { type Places, place, whole } from "./view.ts";
import {
	type About,
	clearanceOf,
	useViewportValue,
	type Viewport,
} from "./viewport.ts";

export interface Space {
	pad: number;
	pair: number;
	port: number;
	gaps: Gaps;
}

export function spaces(chip: number): Space {
	const pair = spacing("gap");
	return {
		pad: spacing("pad"),
		pair,
		port: 2 * spacing("badge"),
		gaps: {
			node: spacing("pad"),
			layer: layerGap(spacing("section"), chip, pair),
			page: spacing("page"),
		},
	};
}

interface Measures {
	head: number;
	reach: ReadonlyMap<string, number>;
	labels: ReadonlyMap<string, Size>;
}

const NONE: Measures = { head: 0, reach: new Map(), labels: new Map() };

const sameMap = <T>(
	a: ReadonlyMap<string, T>,
	b: ReadonlyMap<string, T>,
	same: (one: T, two: T) => boolean,
) =>
	a.size === b.size &&
	[...b].every(([id, value]) => {
		const last = a.get(id);
		return last !== undefined && same(last, value);
	});

const sameMeasures = (a: Measures, b: Measures) =>
	a.head === b.head &&
	sameMap(a.reach, b.reach, (one, two) => one === two) &&
	sameMap(
		a.labels,
		b.labels,
		(one, two) => one.width === two.width && one.height === two.height,
	);

function useMeasures(probe: HTMLElement | null): Measures | null {
	const [measures, setMeasures] = useState<Measures | null>(null);
	useLayoutEffect(() => {
		if (!probe) return;
		const read = () => {
			if (!probe.checkVisibility()) return;
			const labels = new Map<string, Size>();
			for (const part of probe.querySelectorAll<HTMLElement>("[data-label]")) {
				const { width, height } = part.getBoundingClientRect();
				labels.set(part.dataset.label ?? "", { width, height });
			}
			const reach = new Map<string, number>();
			let head = 0;
			for (const frame of probe.querySelectorAll<HTMLElement>("[data-head]")) {
				const text = frame.querySelector("span")?.getBoundingClientRect();
				const row = frame.firstElementChild?.getBoundingClientRect();
				head = Math.max(head, Math.ceil(row?.height ?? 0));
				reach.set(
					frame.dataset.head ?? "",
					(text?.right ?? 0) - frame.getBoundingClientRect().left,
				);
			}
			const next = { head, reach, labels };
			setMeasures((last) => (last && sameMeasures(last, next) ? last : next));
		};
		read();
		const watch = new ResizeObserver(read);
		for (const part of probe.children) watch.observe(part);
		return () => watch.disconnect();
	}, [probe]);
	return measures;
}

const nodeWidth = (): number =>
	Number.parseFloat(
		getComputedStyle(document.documentElement).getPropertyValue(
			"--container-node",
		),
	);

function boxesOf(
	nodes: readonly CanvasNode[],
	places: Places,
	sizes: ReadonlyMap<string, Size>,
): Map<string, Box> {
	const boxes = new Map<string, Box>();
	for (const node of nodes) {
		const size = sizes.get(node.id);
		if (size) boxes.set(node.id, { ...place(node, places), ...size });
	}
	return boxes;
}

export interface Laid {
	positions: ReadonlyMap<string, CanvasPoint>;
	output: ElkNode;
	arranged: boolean;
	set: string;
}

const setOf = (ids: readonly string[]): string => [...ids].sort().join("\0");

interface RunArgs {
	nodes: readonly CanvasNode[];
	edges: readonly CanvasEdge[];
	groups: readonly CanvasGroup[];
	order: readonly string[];
	hollow: readonly string[];
	sizes: ReadonlyMap<string, Size>;
	region: RefObject<HTMLElement | null>;
	viewport: Viewport;
	probe: HTMLElement | null;
	probed: boolean;
	live: ReadonlyMap<string, CanvasPoint>;
	landed: ReadonlyMap<string, CanvasPoint>;
	onMove?: (id: string, position: CanvasPoint) => void;
	ports: boolean;
	glyph: number;
}

export interface GraphRun extends Pick<Opening, "tierAt" | "routeTier"> {
	boxes: ReadonlyMap<string, Box>;
	drawn: ReadonlyMap<string, Box>;
	standing: (id: string | undefined) => Box | undefined;
	about: (id: string) => About;
	routed: Routes;
	space: Space;
	laid: Laid | null;
	set: string;
	placing: boolean;
	measured: boolean;
	placed: boolean;
	arrived: boolean;
	room: string;
	arrange: () => void;
	clearLeft: number;
	clearStack: number;
}

export function runKey(last: string | null, input: ElkInput): string | null {
	const key = graphKey(input);
	return key === last ? null : key;
}

export function tiers(
	graph: Omit<Parameters<typeof routeEdges>[0], "boxes"> & {
		boxes: ReadonlyMap<string, Box>;
		holes: ReadonlyMap<string, Box>;
		glyph: number;
	},
): Pick<Opening, "tierAt" | "routeTier"> {
	const { boxes, holes, groups, glyph, head, pad, left, ports } = graph;
	return {
		tierAt: (side) =>
			glyphTier(boxes, holes, groups, { side, glyph, head, pad, left }),
		routeTier: (side, tier) =>
			routeEdges({
				...graph,
				boxes: tier.boxes,
				head: tier.head,
				pad: tier.pad,
				ports: ports && side === 0,
			}),
	};
}

export function useGraphRun({
	nodes,
	edges,
	groups,
	order,
	hollow,
	sizes,
	region,
	viewport,
	probe,
	probed,
	live,
	landed,
	onMove,
	ports,
	glyph,
}: RunArgs): GraphRun {
	const placing =
		(nodes.length > 0 || hollow.length > 0) &&
		nodes.every((node) => !node.position);
	const measured = nodes.every((node) => sizes.has(node.id));
	const width = nodeWidth();
	const read = useMeasures(probe);
	const measures = probed ? read : NONE;
	const chip = Math.max(
		0,
		...[...(measures?.labels.values() ?? [])].map((s) => s.height),
	);
	const space = spaces(chip);
	const { pad, pair, port } = space;
	const { node: across, layer: down, page } = space.gaps;
	const reach = measures?.reach;
	const lefts = useMemo(
		() => leftPads(groups, reach ?? NONE.reach, { pad, pair, width }),
		[groups, reach, pad, pair, width],
	);
	const input = useMemo(
		(): ElkInput | null =>
			measures
				? {
						nodes,
						edges,
						groups,
						order,
						sizes,
						width,
						head: measures.head,
						pad,
						left: lefts,
						gaps: { node: across, layer: down, page },
					}
				: null,
		[
			measures,
			nodes,
			edges,
			groups,
			order,
			sizes,
			width,
			pad,
			lefts,
			across,
			down,
			page,
		],
	);
	const key = useMemo(() => (input ? graphKey(input) : null), [input]);
	const [laid, setLaid] = useState<Laid | null>(null);
	const [failure, setFailure] = useState<{ error: unknown } | null>(null);
	const current = useRef(key);
	const ran = useRef<string | null>(null);
	const flight = useRef(false);
	const reported = useRef<Laid | null>(null);

	useEffect(() => {
		current.current = key;
	}, [key]);

	const run = useCallback((given: ElkInput, at: string, arranged: boolean) => {
		flight.current = true;
		const graph = elkGraph(given);
		const set = setOf(given.order);
		import("@slotform/react-ui/lib/canvas-layout")
			.then(({ layoutElk }) => layoutElk(graph))
			.then(
				(output) => {
					flight.current = false;
					if (current.current === at)
						setLaid({ positions: fromElk(output), output, arranged, set });
				},
				(error: unknown) => {
					flight.current = false;
					setFailure({ error });
				},
			);
	}, []);

	useEffect(() => {
		if (!placing || !measured || !input) return;
		const due = runKey(ran.current, input);
		if (due === null) return;
		ran.current = due;
		run(input, due, false);
	}, [placing, measured, input, run]);

	const arrange = () => {
		if (flight.current || !measured || !input || !key) return;
		run(input, key, true);
	};

	const [wrapSpace, setWrapSpace] = useState(Number.POSITIVE_INFINITY);
	const [clearLeft, setClearLeft] = useState(0);
	const [clearStack, setClearStack] = useState(0);
	useLayoutEffect(() => {
		const element = region.current;
		if (!element) return;
		const read = () => {
			if (!hasRoom(viewport.size())) return;
			const inset = spacing("page");
			const clear = clearanceOf(element);
			setWrapSpace(viewport.size().width - inset - Math.max(inset, clear.left));
			setClearLeft(clear.left);
			setClearStack(clear.stack);
		};
		read();
		const watch = new ResizeObserver(read);
		watch.observe(element);
		return () => watch.disconnect();
	}, [region, viewport]);
	const computed = useMemo(
		() =>
			laid
				? wrapParts(laid.output, laid.positions, edges, wrapSpace, {
						across,
						down,
					})
				: undefined,
		[laid, edges, wrapSpace, across, down],
	);

	useEffect(() => {
		if (!onMove || !laid || !computed || reported.current === laid) return;
		reported.current = laid;
		for (const id of order) {
			const at = computed.get(id);
			if (at && !hollow.includes(id)) onMove(id, at);
		}
	}, [laid, computed, onMove, order, hollow]);

	const boxes = useMemo(
		() => boxesOf(nodes, { live, landed, computed }, sizes),
		[nodes, live, landed, computed, sizes],
	);
	const arrived = useMemo(
		() =>
			computed !== undefined &&
			nodes.every((node) => {
				const box = boxes.get(node.id);
				const at = computed.get(node.id);
				if (!box || !at) return false;
				const [stands, given] = [whole(box), whole(at)];
				return stands.x === given.x && stands.y === given.y;
			}),
		[nodes, boxes, computed],
	);
	const back = useMemo(() => backEdges(order, edges), [order, edges]);
	const head = measures?.head ?? 0;
	const holes = useMemo(() => {
		const size = { width, height: head + 2 * pad };
		const out = new Map<string, Box>();
		for (const id of hollow) {
			const at = computed?.get(id);
			if (at) out.set(id, { ...at, ...size });
		}
		const unplaced = order.filter((id) => hollow.includes(id) && !out.has(id));
		const row = hollowRow(unplaced, boxes.values(), size, {
			gap: across,
			drop: down,
		});
		for (const [id, box] of row) out.set(id, box);
		return out;
	}, [hollow, order, computed, boxes, head, pad, across, down, width]);
	const side = useViewportValue(viewport, (view) =>
		routeSide(view.k, glyph, pair),
	);
	const labels = measures?.labels ?? NONE.labels;
	const { tierAt, routeTier } = useMemo(
		() =>
			tiers({
				boxes,
				holes,
				groups,
				edges,
				back,
				labels,
				glyph,
				head,
				pad,
				left: lefts,
				pair,
				ports,
				port,
			}),
		[
			boxes,
			holes,
			groups,
			edges,
			back,
			labels,
			glyph,
			head,
			pad,
			lefts,
			pair,
			ports,
			port,
		],
	);
	const tier = useMemo(() => tierAt(side), [tierAt, side]);
	const drawn = tier.cards;
	const routed = useMemo(() => routeTier(side, tier), [routeTier, side, tier]);
	const about = useCallback(
		(id: string): About =>
			(k: number) =>
				tierAt(routeSide(k, glyph, pair)).cards.get(id),
		[tierAt, glyph, pair],
	);

	const standing = useCallback(
		(id: string | undefined) =>
			id === undefined ? undefined : (drawn.get(id) ?? routed.frames.get(id)),
		[drawn, routed],
	);
	const set = useMemo(() => setOf(order), [order]);

	if (failure) throw failure.error;
	return {
		boxes,
		drawn,
		standing,
		about,
		routed,
		tierAt,
		routeTier,
		space,
		laid,
		set,
		placing,
		measured,
		placed: measured && measures !== null && (!placing || laid !== null),
		arrived,
		room: `${wrapSpace}|${across}|${down}`,
		arrange,
		clearLeft,
		clearStack,
	};
}
