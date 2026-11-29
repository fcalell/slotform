import { cn } from "@slotform/ui-core/cn";
import { tuned } from "@slotform/ui-core/paint";
import { rollOf, rollShift } from "@slotform/ui-core/roll";
import { SWAP_IN, SWAP_OUT } from "@slotform/ui-core/roster/shared";
import {
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import type { VarStyle } from "./style.ts";

const MARK_FROM = 0.6;

interface Leaving {
	id: string;
	node: ReactNode;
	shift: number;
}

/** A value that changes while shown (a mark, a figure, a label): when `id` changes the new one enters and the old one, held for the rung, leaves over it (`SWAP_IN`, `SWAP_OUT`). */
export function Swap(props: {
	id: string;
	of?: number;
	scale?: boolean;
	children: ReactNode;
}) {
	const { id, of, scale, children } = props;
	const [at, setAt] = useState({ id, of });
	const [leaving, setLeaving] = useState<Leaving>();
	const drawn = useRef<ReactNode>(children);
	useLayoutEffect(() => {
		drawn.current = children;
	});
	if (at.id !== id) {
		setAt({ id, of });
		setLeaving({
			id: at.id,
			node: drawn.current,
			shift:
				at.of !== undefined && of !== undefined
					? rollShift(rollOf(at.of, of))
					: 0,
		});
	}
	useEffect(() => {
		if (!leaving) return;
		const timer = setTimeout(
			() => setLeaving(undefined),
			scale ? 2 * tuned.fast : tuned.fast,
		);
		return () => clearTimeout(timer);
	}, [leaving, scale]);
	const style = (shift: number, enters = false): VarStyle => ({
		...(shift === 0 ? {} : { "--swap-y": shift }),
		...(scale ? { "--swap-scale": MARK_FROM } : {}),
		...(scale && enters
			? { animationDelay: "var(--transition-duration-fast)" }
			: {}),
	});
	return (
		<span
			className={cn(
				"inline-flex",
				leaving && "relative pointer-events-none",
				of !== undefined && "overflow-clip",
			)}
		>
			{leaving ? (
				<span
					key={`out-${leaving.id}`}
					aria-hidden
					style={style(leaving.shift)}
					className={cn("absolute inset-0 inline-flex", SWAP_OUT)}
				>
					{leaving.node}
				</span>
			) : null}
			<span
				key={id}
				style={style(leaving?.shift ?? 0, true)}
				className={cn("inline-flex", leaving && SWAP_IN)}
			>
				{children}
			</span>
		</span>
	);
}

/** A figure that rolls when its number changes while shown (`rollOf`): `text` is what it reads, `of` the number it is. A clock's tick is no `Roll`: it switches at once. */
export function Roll(props: { text: string; of: number }) {
	return (
		<Swap id={props.text} of={props.of}>
			{props.text}
		</Swap>
	);
}
