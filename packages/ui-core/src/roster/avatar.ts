import { cva } from "class-variance-authority";
import type { AvatarStep } from "../tokens.ts";
import { AVATAR_STEPS } from "../tokens.ts";
import { matrix } from "./shared.ts";

const AVATAR = matrix({
	base: "rounded-full size-[calc(var(--spacing-line-body)+var(--spacing-badge))]",
	variants: {
		step: {
			"1": "bg-avatar-1",
			"2": "bg-avatar-2",
			"3": "bg-avatar-3",
			"4": "bg-avatar-4",
			"5": "bg-avatar-5",
			"6": "bg-avatar-6",
			"7": "bg-avatar-7",
			"8": "bg-avatar-8",
		} satisfies Record<`${AvatarStep}`, string>,
	},
});
export const avatar = cva(AVATAR.base, AVATAR);

const AVATAR_LABEL = matrix({
	base: "text-caption leading-caption tracking-caption font-medium",
	variants: {
		step: {
			"1": "text-avatar-1-ink",
			"2": "text-avatar-2-ink",
			"3": "text-avatar-3-ink",
			"4": "text-avatar-4-ink",
			"5": "text-avatar-5-ink",
			"6": "text-avatar-6-ink",
			"7": "text-avatar-7-ink",
			"8": "text-avatar-8-ink",
		} satisfies Record<`${AvatarStep}`, string>,
	},
});
export const avatarLabel = cva(AVATAR_LABEL.base, AVATAR_LABEL);

export function avatarStep(name: string): `${AvatarStep}` {
	let hash = 0;
	for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
	return String((hash % AVATAR_STEPS.length) + 1) as `${AvatarStep}`;
}
