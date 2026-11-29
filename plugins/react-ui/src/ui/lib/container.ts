import { DOCKED_LOG_FLOOR_ROWS } from "@slotform/ui-core/roster/sheet";
import type { TrailPart } from "@slotform/ui-core/route";
import {
	createContext,
	type RefObject,
	useLayoutEffect,
	useState,
} from "react";
import type { IconAct } from "./act.ts";

export const ShellMenu = createContext<IconAct | undefined>(undefined);

export const PlaceTrail = createContext<readonly TrailPart[]>([]);

export const BackRoute = createContext<string | undefined>(undefined);

export type PaneKind = "place" | "record";

export const PanesContainer = createContext<
	| { name: string | undefined; stand: (kind: PaneKind) => () => void }
	| undefined
>(undefined);

export const InPane = createContext(false);

export const PageTitle = createContext<string | undefined>(undefined);

export interface FootRegionValue {
	height: number;
	chrome: number;
	logFloor: number;
}

const BLOCK_PADDING = ["paddingTop", "paddingBottom"] as const;
const BLOCK_SIDES = [
	...BLOCK_PADDING,
	"borderTopWidth",
	"borderBottomWidth",
] as const;

function sum(
	style: CSSStyleDeclaration,
	sides: readonly (typeof BLOCK_SIDES)[number][],
): number {
	return sides.reduce(
		(total, side) => total + Number.parseFloat(style[side]),
		0,
	);
}

function overPadding(node: HTMLElement | null | undefined): number {
	return node ? sum(getComputedStyle(node), BLOCK_PADDING) : 0;
}

/** The region's measured value and the ref to put on it. */
export function useFootRegion(
	docked: boolean,
	dock: RefObject<HTMLElement | null>,
	over?: RefObject<HTMLElement | null>,
) {
	const [node, ref] = useState<HTMLElement | null>(null);
	const [value, setValue] = useState<FootRegionValue>({
		height: 0,
		chrome: 0,
		logFloor: 0,
	});
	useLayoutEffect(() => {
		if (!node || !docked) return;
		const measure = () => {
			const style = dock.current ? getComputedStyle(dock.current) : null;
			const next = {
				height: Math.round(node.getBoundingClientRect().height),
				chrome:
					(style ? sum(style, BLOCK_SIDES) : 0) + overPadding(over?.current),
				logFloor: style
					? DOCKED_LOG_FLOOR_ROWS *
						Number.parseFloat(style.getPropertyValue("--spacing-row"))
					: 0,
			};
			setValue((last) =>
				last.height === next.height &&
				last.chrome === next.chrome &&
				last.logFloor === next.logFloor
					? last
					: next,
			);
		};
		measure();
		const resize = new ResizeObserver(measure);
		resize.observe(node);
		return () => resize.disconnect();
	}, [node, docked, dock, over]);
	return { value, ref };
}
