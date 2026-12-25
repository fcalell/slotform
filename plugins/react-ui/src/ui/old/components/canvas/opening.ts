import type { CanvasNode } from "@slotform/ui-core/descriptors";
import {
	type RefObject,
	useCallback,
	useEffect,
	useEffectEvent,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { spacing } from "../../../lib/measure.ts";
import { minZoomFor } from "./floor.ts";
import { hasRoom, type Size } from "./geometry.ts";
import type { GraphRun, Laid } from "./layout.ts";
import { fitView, type Opening, openingView } from "./open.ts";
import type { Viewport } from "./viewport.ts";

interface OpeningArgs {
	region: RefObject<HTMLElement | null>;
	nodes: readonly CanvasNode[];
	order: readonly string[];
	sizes: ReadonlyMap<string, Size>;
	glyph: number;
	names: number;
	selected?: string;
}

interface OpeningView {
	minZoom: number;
	ready: boolean;
	fit: () => void;
}

export function useOpeningView(
	run: GraphRun,
	viewport: Viewport,
	{ region, nodes, order, sizes, glyph, names, selected }: OpeningArgs,
): OpeningView {
	const {
		boxes,
		drawn,
		standing,
		tierAt,
		routeTier,
		laid,
		set,
		placing,
		measured,
		placed,
		arrived,
		room,
	} = run;
	const { pair } = run.space;
	const [ready, setReady] = useState(false);

	const anchor = useMemo(
		() =>
			order.find((id) => {
				const tone = nodes.find((node) => node.id === id)?.status?.tone;
				return tone === "running" || tone === "failed";
			}) ?? order[0],
		[nodes, order],
	);

	const opening = useCallback((): Opening | null => {
		if (!region.current) return null;
		const inline = spacing("pad");
		return {
			pane: viewport.size(),
			inset: spacing("page"),
			clear: viewport.clearance(),
			icon: { start: inline, end: inline + spacing("control") },
			glyph,
			pair,
			names,
			boxes,
			anchor,
			tierAt,
			routeTier,
		};
	}, [region, viewport, tierAt, routeTier, glyph, names, pair, boxes, anchor]);
	const minZoom = useMemo(
		() => minZoomFor([...boxes.values()], glyph, pair),
		[boxes, glyph, pair],
	);
	useEffect(() => {
		viewport.limit(minZoom);
	}, [viewport, minZoom]);
	const fitTo = useCallback(
		(whole: boolean) => {
			const o = opening();
			if (!o) return;
			const view = whole ? fitView(o, minZoom) : openingView(o);
			viewport.limit(minZoom);
			viewport[whole ? "go" : "set"](view);
			viewport.settle();
		},
		[opening, viewport, minZoom],
	);
	const open = useCallback(() => fitTo(false), [fitTo]);
	const fit = useCallback(() => fitTo(true), [fitTo]);
	const openArranged = useEffectEvent(open);
	const framed = useRef<Laid | null>(null);
	useLayoutEffect(() => {
		if (!laid?.arranged || !arrived || framed.current === laid) return;
		framed.current = laid;
		openArranged();
	}, [laid, arrived]);

	const openOn = useEffectEvent(() => {
		open();
		const box = standing(selected);
		if (box) viewport.centreOn(box, [...drawn.values()], "set");
	});

	const [roomy, setRoomy] = useState(false);

	const opened = useRef(set);
	useLayoutEffect(() => {
		const element = region.current;
		if (ready || !element || !placed || !roomy) return;
		openOn();
		opened.current = set;
		setReady(true);
	}, [ready, placed, roomy, region, set]);
	const refit = useEffectEvent(() => {
		if (!hasRoom(viewport.size())) return;
		const box = standing(selected);
		if (box) viewport.centreOn(box, [...drawn.values()], "go");
		else open();
	});
	const resized = useEffectEvent((was: Size) => {
		if (!ready) return;
		if (hasRoom(was)) refit();
		else if (hasRoom(viewport.size())) openOn();
	});
	useEffect(() => {
		const element = region.current;
		if (!element) return;
		let last = viewport.size();
		setRoomy(hasRoom(last));
		const watch = new ResizeObserver(() => {
			const size = viewport.size();
			if (size.width === last.width && size.height === last.height) return;
			const was = last;
			last = size;
			setRoomy(hasRoom(size));
			resized(was);
		});
		watch.observe(element);
		return () => watch.disconnect();
	}, [region, viewport]);
	const wrappedFor = useRef<{ laid: Laid | null; room: string } | null>(null);
	useLayoutEffect(() => {
		if (!ready || !laid) return;
		const was = wrappedFor.current;
		if (was && was.laid === laid && was.room !== room) refit();
		wrappedFor.current = { laid, room };
	}, [ready, laid, room]);

	useLayoutEffect(() => {
		if (!ready || opened.current === set) return;
		if (!placing) {
			opened.current = set;
			return;
		}
		if (!measured || laid?.set !== set) return;
		opened.current = set;
		if (viewport.moved()) return;
		refit();
	}, [ready, set, placing, measured, laid, viewport]);

	const basis = useRef<{ laid: Laid | null; sizes: typeof sizes } | null>(null);
	useLayoutEffect(() => {
		if (!ready) return;
		const was = basis.current;
		basis.current = { laid, sizes };
		if (!was || (was.laid === laid && was.sizes === sizes)) return;
		if (laid?.arranged && was.laid !== laid) return;
		if (!measured || viewport.moved()) return;
		refit();
	}, [ready, laid, sizes, measured, viewport]);

	return { minZoom, ready, fit };
}
