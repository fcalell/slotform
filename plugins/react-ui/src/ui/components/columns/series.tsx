import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { Rove } from "../../lib/rove.ts";

type Point = {
	name: string;
	short: string;
	total: string;
	label: string;
	bar: (selected: boolean) => ReactNode;
	details?: ReactNode;
};

export function Series({
	title,
	points,
}: {
	title: string;
	points: readonly Point[];
}) {
	const [chosen, setChosen] = useState<string>();
	const shown = points.find(({ name }) => name === chosen) ?? points.at(-1);
	const toolbar = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const row = toolbar.current;
		if (!row) return;
		const reveal = () => {
			const button = row.querySelector('[aria-pressed="true"]');
			if (!button || !row.clientWidth) return;
			const box = row.getBoundingClientRect();
			const item = button.getBoundingClientRect();
			if (item.left < box.left) row.scrollLeft += item.left - box.left;
			else if (item.right > box.right) row.scrollLeft += item.right - box.right;
		};
		reveal();
		const observer = new ResizeObserver(reveal);
		observer.observe(row);
		return () => observer.disconnect();
	}, [shown?.name, points.length]);
	return (
		<section aria-label={title} className="min-w-0 wrap-anywhere">
			<div className="flex flex-wrap justify-between gap-x-3 text-ink-3 text-small">
				<h2>{title}</h2>
				{shown && (
					<span role="status" className="text-ink-2 tabular-nums">
						{shown.name}{" "}
						<span className="font-semibold text-ink">{shown.total}</span>
					</span>
				)}
			</div>
			<div
				ref={toolbar}
				role="toolbar"
				aria-label={title}
				className="mt-3 grid grid-flow-col auto-cols-[minmax(max-content,1fr)] overflow-x-auto"
			>
				<Rove.Root>
					{points.map(({ name, short, label, bar }) => {
						const selected = name === shown?.name;
						const choose = () => setChosen(name);
						return (
							<Rove.Item
								value={name}
								preferred={selected}
								key={name}
								type="button"
								aria-label={label}
								aria-pressed={selected}
								onClick={choose}
								onPointerEnter={(event) => {
									if (
										event.pointerType === "mouse" &&
										!toolbar.current?.contains(document.activeElement)
									)
										choose();
								}}
								onFocus={choose}
								className="flex min-w-(--control-height) flex-col rounded-lg focus-visible:-outline-offset-4"
							>
								{bar(selected)}
								<span
									className={`w-full max-w-44 self-center px-1 pt-1.5 text-center text-small ${selected ? "font-semibold text-ink underline underline-offset-2" : "text-ink-2"}`}
								>
									{short}
								</span>
							</Rove.Item>
						);
					})}
				</Rove.Root>
			</div>
			{shown?.details}
		</section>
	);
}
