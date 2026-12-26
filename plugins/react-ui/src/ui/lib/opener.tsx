import { type ReactNode, useEffect, useRef } from "react";
import { Icon, type Leading, leadingOf } from "../components/icon/index.tsx";
import { useSetting } from "../components/setting/index.tsx";
import { usePopover } from "./popover.ts";

const CONTROL =
	"min-h-11 w-full rounded-xl bg-surface px-3 text-body text-ink @min-[900px]/app:min-h-9";

export function Slot({ children }: { children: ReactNode }) {
	return (
		<span className="relative top-px flex h-6 w-4.5 shrink-0 items-center justify-center text-ink-2">
			{children}
		</span>
	);
}

export type Opens = keyof typeof WIDTHS;

const WIDTHS = {
	full: "inset-x-0",
	start: "left-0 w-max min-w-full max-w-88",
	end: "right-0 w-88 max-w-[88cqw]",
};

export function Drop({
	label,
	opens,
	children,
}: {
	label: string;
	opens: Opens;
	children: ReactNode;
}) {
	const box = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		box.current?.scrollIntoView({ block: "nearest" });
	}, []);
	return (
		<span
			ref={box}
			role="dialog"
			aria-label={label}
			className={`enter absolute top-full z-30 mt-1 block scroll-my-10 overflow-hidden rounded-2xl bg-page shadow-(--overlay) ${WIDTHS[opens]}`}
		>
			{children}
		</span>
	);
}

export function Opener({
	label,
	icon,
	value,
	line,
	empty = "Choose",
	wrong,
	opens = "full",
	list,
	children,
}: {
	label?: string;
	icon?: Leading;
	value?: ReactNode;
	line?: string;
	empty?: string;
	wrong?: boolean;
	opens?: Opens;
	list?: boolean;
	children: (close: () => void) => ReactNode;
}) {
	const { open, setOpen, box } = usePopover();
	const setting = useSetting();
	const name = label ?? setting.label;
	return (
		<span ref={box} className="relative block min-w-0">
			<button
				type="button"
				aria-label={name}
				aria-haspopup={list ? "listbox" : "dialog"}
				aria-expanded={open}
				onClick={() => setOpen(!open)}
				className={`${CONTROL} flex gap-2.5 text-left transition-colors hover:bg-pressed ${line ? "items-start py-2.5" : "items-center py-1.5"} ${open ? "bg-pressed" : ""} ${(wrong ?? setting.wrong) ? "outline-2 outline-failed" : ""}`}
			>
				{icon && <Slot>{leadingOf(icon)}</Slot>}
				<span className="min-w-0 flex-1">
					<span
						className={`block truncate ${value ? "" : "text-ink-3"} ${line ? "font-semibold" : ""}`}
					>
						{value ?? empty}
					</span>
					{line && (
						<span className="line-clamp-2 text-pretty text-ink-2 text-small">
							{line}
						</span>
					)}
				</span>
				<span className="flex h-6 shrink-0 items-center">
					<span className="-mr-0.5 text-ink-3">
						<Icon name="ChevronsUpDown" size="small" />
					</span>
				</span>
			</button>
			{open && (
				<Drop label={name} opens={opens}>
					{children(() => setOpen(false))}
				</Drop>
			)}
		</span>
	);
}
