import { use, useRef } from "react";
import { UiLocale } from "../../lib/locale.ts";
import { ButtonIcon } from "../button/index.tsx";
import { Icon } from "../icon/index.tsx";

/** A search field. It stands in a row of its own under a pane's bar. */
export function Search({
	label,
	value,
	onChange,
}: {
	label: string;
	value: string;
	onChange: (value: string) => void;
}) {
	const { labels } = use(UiLocale);
	const input = useRef<HTMLInputElement>(null);
	return (
		<label className="flex h-(--control-height) min-w-0 items-center gap-3 rounded-xl bg-surface pr-1 pl-3 focus-within:outline-2 focus-within:outline-ink-3 forced-colors:border">
			<span className="text-ink-2">
				<Icon name="Search" />
			</span>
			<input
				ref={input}
				type="text"
				inputMode="search"
				aria-label={label}
				placeholder={label}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				className="min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-ink-3"
			/>
			{value && (
				<ButtonIcon
					icon="X"
					label={labels.clearSearch}
					place="search"
					onAct={() => {
						onChange("");
						input.current?.focus();
					}}
				/>
			)}
		</label>
	);
}
