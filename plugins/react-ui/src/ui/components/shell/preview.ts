import {
	type FocusEvent,
	type KeyboardEvent,
	type PointerEvent,
	type RefObject,
	useEffect,
	useRef,
	useState,
} from "react";
import { keyed } from "../../lib/modality.ts";

const DWELL = 120;
const LINGER = 150;
const STILL = 60;

interface Spot {
	x: number;
	y: number;
}
interface Point extends Spot {
	t: number;
}

interface Preview {
	shown: string | undefined;
	held: string | undefined;
	point: (entry: string, wait: boolean) => void;
	hold: () => void;
	back: () => void;
	nav: {
		onPointerEnter: () => void;
		onPointerOut: (event: PointerEvent<HTMLElement>) => void;
		onPointerMove: (event: PointerEvent<HTMLElement>) => void;
		onPointerLeave: (event: PointerEvent<HTMLElement>) => void;
		onFocus: (event: FocusEvent<HTMLElement>) => void;
		onBlur: (event: FocusEvent<HTMLElement>) => void;
		onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
	};
	column: {
		places: RefObject<HTMLDivElement | null>;
		onPointerEnter: () => void;
	};
}

/** The rail's column. */
export function usePreview(props: {
	at: string;
	docked: boolean;
	owner: string | undefined;
	entries: readonly string[];
}): Preview {
	const { at, docked, owner, entries } = props;
	const known = (entry: string | undefined) =>
		entry !== undefined && entries.includes(entry) ? entry : undefined;
	const top = entries[0];
	const [shown, setShown] = useState<{
		entry: string;
		at: string;
		open: boolean;
	}>();
	const opening = useRef<ReturnType<typeof setTimeout>>(undefined);
	const closing = useRef<ReturnType<typeof setTimeout>>(undefined);
	const inside = useRef(false);
	const focused = useRef(false);
	const path = useRef<readonly Point[]>([]);
	const places = useRef<HTMLDivElement>(null);
	useEffect(
		() => () => {
			clearTimeout(opening.current);
			clearTimeout(closing.current);
		},
		[],
	);
	const live = shown?.open && shown.at === at ? known(shown.entry) : undefined;
	const last = known(shown?.entry);
	const standing = docked ? (live ?? owner ?? last ?? top) : live;
	const show = (entry: string) => setShown({ entry, at, open: true });
	const back = () => {
		clearTimeout(opening.current);
		clearTimeout(closing.current);
		setShown((was) => {
			const entry = standing ?? was?.entry;
			return entry === undefined ? undefined : { entry, at, open: false };
		});
	};
	const point = (entry: string, wait: boolean) => {
		clearTimeout(opening.current);
		if (!wait) return show(entry);
		if (
			standing !== undefined &&
			standing !== entry &&
			places.current &&
			aiming(moving(path.current, performance.now()), places.current)
		) {
			opening.current = setTimeout(() => point(entry, true), STILL);
			return;
		}
		if (standing !== undefined) return show(entry);
		opening.current = setTimeout(() => show(entry), DWELL);
	};
	const hold = () => clearTimeout(opening.current);
	const leave = (nav: HTMLElement) => {
		clearTimeout(closing.current);
		closing.current = setTimeout(() => {
			const menu = nav.querySelector('[aria-haspopup][aria-expanded="true"]');
			if (!(menu || (keyed() && focused.current) || inside.current)) back();
		}, LINGER);
	};
	return {
		shown: standing,
		held: standing ?? last ?? owner ?? top,
		point,
		hold,
		back,
		nav: {
			onPointerEnter: () => {
				inside.current = true;
			},
			onPointerOut: (event) => {
				path.current = tracked(path.current, event);
			},
			onPointerMove: (event) => {
				path.current = tracked(path.current, event);
			},
			onPointerLeave: (event) => {
				inside.current = false;
				hold();
				leave(event.currentTarget);
			},
			onFocus: (event) => {
				focused.current = true;
				leave(event.currentTarget);
			},
			onBlur: (event) => {
				focused.current = false;
				if (!event.currentTarget.contains(event.relatedTarget))
					leave(event.currentTarget);
			},
			onKeyDown: (event) => {
				if (event.key === "Escape") back();
			},
		},
		column: { places, onPointerEnter: hold },
	};
}

function tracked(
	path: readonly Point[],
	event: { clientX: number; clientY: number; timeStamp: number },
): readonly Point[] {
	const last = path.at(-1);
	if (last && last.x === event.clientX && last.y === event.clientY) return path;
	const point = { x: event.clientX, y: event.clientY, t: event.timeStamp };
	return moving([...path, point], point.t);
}

function moving(path: readonly Point[], at: number): readonly Point[] {
	const start = path.findIndex((one) => at - one.t <= STILL);
	return start < 0 ? [] : path.slice(Math.max(0, start - 1));
}

function aiming(path: readonly Point[], places: HTMLElement) {
	const then = path[0];
	const now = path.at(-1);
	if (!then || !now || then === now) return false;
	const box = places.getBoundingClientRect();
	const foot = places.lastElementChild?.getBoundingClientRect().bottom;
	const rtl = getComputedStyle(places).direction === "rtl";
	const edge = rtl ? box.right : box.left;
	if (rtl ? now.x <= edge : now.x >= edge) return false;
	const top = { x: edge, y: box.top };
	const bottom = { x: edge, y: Math.min(box.bottom, foot ?? box.top) };
	const side = (a: Spot, b: Spot) =>
		Math.sign((b.x - a.x) * (now.y - a.y) - (b.y - a.y) * (now.x - a.x));
	const sides = [side(then, top), side(top, bottom), side(bottom, then)];
	return !(sides.includes(1) && sides.includes(-1));
}
