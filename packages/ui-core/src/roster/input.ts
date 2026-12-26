import { cva } from "class-variance-authority";
import { ANSWER, matrix, type RosterEntry } from "./shared.ts";

export const inputEntry: RosterEntry = {
	states: ["rest", "hover", "focus", "disabled", "error", "empty", "pending"],
};

const TEXT_AREA = matrix({
	base: `rounded-control border px-pad py-gap bg-old-surface ${ANSWER}`,
	variants: {
		state: {
			rest: "border-edge",
			error: "border-edge-error",
		},
	},
	defaultVariants: { state: "rest" },
});
export const textArea = cva(TEXT_AREA.base, TEXT_AREA);

const TEXT_AREA_BUDGET = matrix({
	base: "text-caption leading-caption tracking-caption font-normal tabular-nums",
	variants: {
		state: {
			rest: "text-ink-meta",
			error: "text-ink-error",
		},
	},
	defaultVariants: { state: "rest" },
});
export const textAreaBudget = cva(TEXT_AREA_BUDGET.base, TEXT_AREA_BUDGET);

const OTP_BOX = matrix({
	base: `w-[calc(var(--spacing-line-body)+2*var(--spacing-pad))] min-w-0 shrink aspect-square rounded-control border bg-old-surface ${ANSWER}`,
	variants: {
		state: {
			rest: "border-edge",
			error: "border-edge-error",
		},
	},
	defaultVariants: { state: "rest" },
});
export const otpBox = cva(OTP_BOX.base, OTP_BOX);

export const FIELD_UNIT =
	"max-w-measure-short text-old-body leading-old-body font-normal text-ink-meta";

export const TEXT_AREA_VALUE = "min-h-[calc(3*var(--spacing-line-body))]";
export const OTP = "gap-gap";

export const OTP_DIGIT =
	"text-old-heading leading-old-heading font-medium text-ink-body font-mono";

const FIELD_VALUE = matrix({
	base: "",
	variants: {
		kind: {
			text: "text-old-body leading-old-body font-normal text-ink-body",
			code: "text-code leading-code font-normal font-mono text-ink-body",
			search: "text-old-body leading-old-body font-normal text-ink-body",
		},
	},
	defaultVariants: { kind: "text" },
});
export const fieldValue = cva(FIELD_VALUE.base, FIELD_VALUE);

export type FieldKind = keyof (typeof FIELD_VALUE)["variants"]["kind"];

const FIELD = matrix({
	base: `min-h-control gap-gap rounded-control border bg-old-surface ${ANSWER}`,
	variants: {
		trailing: {
			none: "px-pad",
			act: "pl-pad pr-gap",
		},
		state: {
			rest: "border-edge",
			error: "border-edge-error",
		},
	},
	defaultVariants: { trailing: "none", state: "rest" },
});
export const field = cva(FIELD.base, FIELD);

export const FIELD_PLACEHOLDER = "text-ink-meta";

export const FIELD_GLYPH = "text-ink-meta";
