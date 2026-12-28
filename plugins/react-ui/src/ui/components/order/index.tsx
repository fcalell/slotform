import { moveEntry } from "@slotform/ui-core/drag";
import {
	type ReactNode,
	useEffect,
	useLayoutEffect,
	useRef,
	useState,
} from "react";
import { useHeld } from "../../lib/act.ts";
import { type Lifted, placeOf, topOf, useGlide } from "../../lib/glide.ts";
import { Icon } from "../icon/index.tsx";

const STEPS: Record<string, (at: number, last: number) => number> = {
	ArrowUp: (at) => Math.max(0, at - 1),
	ArrowDown: (at, last) => Math.min(last, at + 1),
	Home: () => 0,
	End: (_, last) => last,
};

type Held = Omit<Lifted, "at"> & {
	readonly id: string;
	readonly order: readonly string[];
};

/** Rows that the person puts in order, by their handle or with the arrow keys on it. */
export function Order({
	label,
	ids,
	nameOf,
	plain = false,
	onOrder,
	children,
}: {
	label: string;
	ids: readonly string[];
	nameOf: (id: string) => string;
	/** The rows carry no number, for an order that only says what stands first. */
	plain?: boolean;
	/** Hears the new order once a row is let go. The rows go back if a promise that it returns fails. */
	onOrder: (ids: readonly string[]) => unknown;
	children: (id: string) => ReactNode;
}) {
	const [now, hold] = useHeld(ids);
	const [held, setHeld] = useState<Held>();
	const list = useRef<HTMLOListElement>(null);
	const rows = held?.order ?? now;
	useGlide(list, held && { ...held, at: held.order.indexOf(held.id) });
	const save = (order: readonly string[]) => hold(order, () => onOrder(order));
	const heard = useRef({ held, was: rows, save });
	useLayoutEffect(() => {
		heard.current = { held, was: now, save };
	});
	const holds = held !== undefined;
	useEffect(() => {
		if (!holds) return;
		const onMove = (event: PointerEvent) => {
			const moved = heard.current.held;
			if (!moved) return;
			const at = moved.order.indexOf(moved.id);
			const to = placeOf(
				[...(list.current?.children ?? [])] as HTMLElement[],
				at,
				moved.top + event.clientY - moved.from,
			);
			setHeld({
				...moved,
				y: event.clientY,
				order: to === at ? moved.order : moveEntry(moved.order, at, to),
			});
		};
		const onDrop = () => {
			const { held: moved, was, save } = heard.current;
			setHeld(undefined);
			if (moved?.order.some((id, at) => id !== was[at])) save(moved.order);
		};
		const onCancel = () => setHeld(undefined);
		const onKey = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.preventDefault();
			event.stopImmediatePropagation();
			onCancel();
		};
		window.addEventListener("pointermove", onMove);
		window.addEventListener("pointerup", onDrop);
		window.addEventListener("pointercancel", onCancel);
		window.addEventListener("keydown", onKey, true);
		return () => {
			window.removeEventListener("pointermove", onMove);
			window.removeEventListener("pointerup", onDrop);
			window.removeEventListener("pointercancel", onCancel);
			window.removeEventListener("keydown", onKey, true);
		};
	}, [holds]);
	return (
		<ol ref={list} aria-label={label} className="relative -mx-3 grid">
			{rows.map((id, index) => (
				<li
					key={id}
					className={`flex items-center gap-2 rounded-xl pr-3 pl-1 transition-shadow ${held?.id === id ? "relative z-10 bg-page shadow-(--overlay)" : ""}`}
				>
					<button
						type="button"
						aria-label={`Move ${nameOf(id)}, place ${index + 1} of ${rows.length}`}
						onPointerDown={(event) => {
							const row = list.current?.children[index];
							if (event.button !== 0 || !(row instanceof HTMLElement)) return;
							const { clientY } = event;
							setHeld({
								id,
								order: rows,
								top: topOf(row),
								from: clientY,
								y: clientY,
							});
						}}
						onKeyDown={(event) => {
							const to = STEPS[event.key]?.(index, rows.length - 1);
							if (to === undefined || held) return;
							event.preventDefault();
							if (to !== index) save(moveEntry(rows, index, to));
						}}
						className="reach relative flex h-11 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-ink-3 hover:text-ink active:cursor-grabbing @min-[900px]/app:h-10"
					>
						<Icon name="GripVertical" />
					</button>
					{!plain && (
						<span className="w-4 shrink-0 text-ink-3 text-small tabular-nums">
							{index + 1}
						</span>
					)}
					<div className="min-w-0 flex-1">{children(id)}</div>
				</li>
			))}
		</ol>
	);
}
