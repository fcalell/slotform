import { FieldControl, useFieldControl } from "@ui-sdk/react/field";
import { Popover, PopoverContent, PopoverTrigger } from "@ui-sdk/react/popover";
import { type ComponentProps, type ReactNode, use, useState } from "react";
import { Icon, type Leading, leadingOf } from "../components/icon/index.tsx";
import { Slot } from "../components/row/body.tsx";
import { useSetting } from "../components/setting/index.tsx";
import { UiLocale } from "./locale.ts";
import { Parent, usePanel } from "./portal.ts";

const CONTROL =
	"min-h-(--control-height) w-full rounded-xl bg-surface px-3 text-body text-ink forced-colors:border";

export type Opens = keyof typeof WIDTHS;

const WIDTHS = {
	full: "w-(--anchor-width) max-w-(--available-width)",
	start: "w-max min-w-(--anchor-width) max-w-88",
	end: "w-88 max-w-[88cqw]",
};

export function Drop({
	label,
	opens,
	button,
	children,
}: {
	label: string;
	opens: Opens | "switcher";
	button: (open: boolean) => ComponentProps<typeof PopoverTrigger>;
	children: (close: () => void) => ReactNode;
}) {
	const { trigger, ref, container, panel } = usePanel();
	const [open, setOpen] = useState(false);
	const close = () => setOpen(false);
	return (
		<Popover open={open} onOpenChange={setOpen} container={container}>
			<PopoverTrigger {...button(open)} ref={trigger} />
			<PopoverContent
				ref={ref}
				aria-label={label}
				align={opens === "end" ? "end" : "start"}
				sideOffset={4}
				className={`enter z-30 flex max-h-(--available-height) flex-col overflow-hidden rounded-2xl bg-page shadow-(--overlay) outline-none ${opens === "switcher" ? "w-72" : WIDTHS[opens]}`}
			>
				<Parent value={panel}>{children(close)}</Parent>
			</PopoverContent>
		</Popover>
	);
}

export function Opener({
	label,
	icon,
	value,
	line,
	empty: givenEmpty,
	wrong,
	opens = "full",
	children,
}: {
	label?: string;
	icon?: Leading;
	value?: ReactNode;
	line?: string;
	empty?: string;
	wrong?: boolean;
	opens?: Opens;
	children: (close: () => void) => ReactNode;
}) {
	const { labels } = use(UiLocale);
	const empty = givenEmpty ?? labels.choose;
	const field = useFieldControl();
	const setting = useSetting();
	const name = label ?? setting.label;
	const invalid = wrong ?? setting.wrong;
	const props = { "aria-label": name, "aria-invalid": invalid };
	return (
		<Drop
			label={name}
			opens={opens}
			button={(open) => ({
				...props,
				render: field ? (
					<FieldControl render={<button type="button" />} />
				) : undefined,
				className: `${CONTROL} flex gap-2.5 text-left transition-colors hover:bg-pressed ${line ? "items-start py-2.5" : "items-center py-1.5"} ${open ? "bg-pressed" : ""} ${invalid ? "outline-2 outline-failed" : ""}`,
				children: (
					<>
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
					</>
				),
			})}
		>
			{children}
		</Drop>
	);
}
