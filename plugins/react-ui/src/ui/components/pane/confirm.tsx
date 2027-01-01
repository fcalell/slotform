import { isComposing } from "@ui-sdk/core";
import { Children, type ReactNode, use } from "react";
import type { Act } from "../../lib/act.ts";
import { UiLocale } from "../../lib/locale.ts";
import { Actions, Button } from "../button/index.tsx";

function focusQuestion(box: HTMLFieldSetElement | null) {
	if (!box) return;
	const owner = box.ownerDocument;
	const from = owner.activeElement;
	box.lastElementChild?.querySelector("button")?.focus({ preventScroll: true });
	return () => {
		const active = owner.activeElement;
		if (active !== owner.body && !box.contains(active)) return;
		if (from instanceof HTMLElement && from.isConnected)
			from.focus({ preventScroll: true });
	};
}

/** The question before something that cannot be undone, at the foot of its pane. */
export function Confirm({
	text,
	act,
	children,
	onKeep,
}: {
	text: string;
	act: Act;
	/** What the question is about, such as a list. The question then stands over it. */
	children?: ReactNode;
	onKeep: () => void;
}) {
	const { labels } = use(UiLocale);
	const heads = Children.toArray(children).length > 0;
	return (
		<fieldset
			ref={focusQuestion}
			aria-label={text}
			onKeyDown={(event) => {
				if (
					event.key !== "Escape" ||
					event.defaultPrevented ||
					isComposing(event)
				)
					return;
				event.stopPropagation();
				onKeep();
			}}
			className="enter grid min-w-0 gap-3"
		>
			{heads && <p className="text-pretty text-body text-ink">{text}</p>}
			{children}
			<Actions question={heads ? undefined : text}>
				<Button size="large" label={labels.cancel} onAct={onKeep} />
				<Button size="large" {...act} primary />
			</Actions>
		</fieldset>
	);
}
