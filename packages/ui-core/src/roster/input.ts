import { ANSWER, build, matrix, type RosterEntry } from "./shared.ts";

export const inputEntry: RosterEntry = {
	states: ["rest", "hover", "focus", "disabled", "error", "empty", "pending"],
};

export const TEXT_AREA = matrix({
	base: `rounded-control border px-pad py-gap bg-surface ${ANSWER}`,
	variants: {
		state: {
			rest: "border-edge",
			error: "border-edge-error",
		},
	},
	defaultVariants: { state: "rest" },
});

export const TEXT_AREA_BUDGET = matrix({
	base: "text-caption leading-caption tracking-caption font-normal tabular-nums",
	variants: {
		state: {
			rest: "text-ink-meta",
			error: "text-ink-error",
		},
	},
	defaultVariants: { state: "rest" },
});

export const OTP_BOX = matrix({
	base: `w-[calc(var(--spacing-line-body)+2*var(--spacing-pad))] min-w-0 shrink aspect-square rounded-control border bg-surface ${ANSWER}`,
	variants: {
		state: {
			rest: "border-edge",
			error: "border-edge-error",
		},
	},
	defaultVariants: { state: "rest" },
});

export const textArea = build(TEXT_AREA);
export const textAreaBudget = build(TEXT_AREA_BUDGET);
export const otpBox = build(OTP_BOX);

export const FIELD_UNIT =
	"max-w-measure-short text-body leading-body font-normal text-ink-meta";

export const TEXT_AREA_VALUE = "min-h-[calc(3*var(--spacing-line-body))]";
export const OTP = "gap-gap";

export const OTP_DIGIT =
	"text-heading leading-heading font-medium text-ink-body font-mono";

export const FIELD_VALUE = matrix({
	base: "",
	variants: {
		kind: {
			text: "text-body leading-body font-normal text-ink-body",
			code: "text-code leading-code font-normal font-mono text-ink-body",
			search: "text-body leading-body font-normal text-ink-body",
		},
	},
	defaultVariants: { kind: "text" },
});

export type FieldKind = keyof (typeof FIELD_VALUE)["variants"]["kind"];
