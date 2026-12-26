import type { IconName } from "@slotform/ui-core/descriptors";
import { Icon } from "../icon/index.tsx";

export function EndButton({
	icon,
	label,
	ended,
	className,
	onPress,
}: {
	icon: IconName;
	label: string;
	ended: boolean;
	className: string;
	onPress: () => void;
}) {
	return (
		<button
			type="button"
			aria-label={label}
			title={label}
			aria-disabled={ended || undefined}
			onClick={() => !ended && onPress()}
			className={`inline-flex shrink-0 items-center justify-center rounded-xl text-ink-2 transition hover:text-ink aria-disabled:cursor-default aria-disabled:opacity-35 ${className}`}
		>
			<Icon name={icon} />
		</button>
	);
}
