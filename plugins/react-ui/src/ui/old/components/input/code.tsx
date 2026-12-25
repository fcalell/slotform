import { OTPField } from "@base-ui/react/otp-field";
import { drew, isThenable } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import { usePort } from "@slotform/ui-core/react/port";
import { useWords } from "@slotform/ui-core/react/words";
import { OTP, OTP_DIGIT, otpBox } from "@slotform/ui-core/roster/input";
import { FLOW_IN, text } from "@slotform/ui-core/roster/shared";
import { useOneAct } from "../../../lib/act.ts";
import { useModality } from "../../../lib/modality.ts";
import { Spinner } from "../../atoms/spinner/index.tsx";
import type { CodeInputProps } from "./index.tsx";
import { useRefusal } from "./refusal.tsx";

const STACK = "flex flex-col gap-gap";
const ROW = "flex items-center";
const SLOT = "text-center focus-ring-inside";
const LINE = "flex items-center gap-gap";

/** The row of digit boxes a `code` Input draws, one input each, named by the field's label; the box that holds focus rings. Outside the package's exports. */
export function CodeField({
	length,
	value,
	onChange,
	onComplete,
}: CodeInputProps) {
	useModality();
	const words = useWords();
	const port = usePort();
	const { refused, refuse, wired, line } = useRefusal();
	const attempt = (code: string): unknown => {
		const result = onComplete?.(code);
		if (!isThenable(result)) return result;
		return Promise.resolve(result).catch((error: unknown) => {
			drew(error);
			refuse(port.refusal(error) ?? words.actFailed);
		});
	};
	const acting = useOneAct("line", (code) => ({
		onAct: () => attempt(code as string),
	}));
	const checking = acting.pending !== undefined;
	return (
		<div className={STACK}>
			<OTPField.Root
				length={length}
				value={value}
				onValueChange={(next) => {
					refuse(undefined);
					onChange(next);
				}}
				onValueComplete={(code) => acting.press(true, code)}
				readOnly={checking}
				className={cn(OTP, ROW)}
			>
				{Array.from({ length }, (_, index) => (
					<OTPField.Input
						key={index}
						render={(slot) => <input {...slot} {...wired(slot)} />}
						className={(state) =>
							cn(
								otpBox({
									state: state.valid === false || refused ? "error" : "rest",
								}),
								OTP_DIGIT,
								SLOT,
							)
						}
					/>
				))}
			</OTPField.Root>
			{checking ? (
				<p role="status" className={cn(text({ role: "meta" }), LINE, FLOW_IN)}>
					<Spinner />
					<span>{words.checking}</span>
				</p>
			) : null}
			{line}
		</div>
	);
}
