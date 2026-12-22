import type { Offered } from "@slotform/ui-core/acts";
import { cn } from "@slotform/ui-core/cn";
import type { PickedFile } from "@slotform/ui-core/descriptors";
import { type Held, heldWords, type Mutation } from "@slotform/ui-core/form";
import { groupsOf, type PickOptions } from "@slotform/ui-core/pick";
import { type FieldModel, useFormModel } from "@slotform/ui-core/react/form";
import { useFrame, useSelections } from "@slotform/ui-core/react/read";
import { useTouchState } from "@slotform/ui-core/react/touched";
import { useWords } from "@slotform/ui-core/react/words";
import { type Datum, isSelection, select } from "@slotform/ui-core/read";
import type { RowTitle } from "@slotform/ui-core/roster/descriptors";
import { text } from "@slotform/ui-core/roster/shared";
import { filled, type Words } from "@slotform/ui-core/tokens";
import type { BarAct } from "../../lib/act.ts";
import type { Empty } from "../../lib/empty.tsx";
import { Painted } from "../../lib/paint.tsx";
import { toast } from "../../lib/toast.ts";
import { FieldAround, type FieldFacts } from "../form-field/index.tsx";
import { Input, InputField, ProseField } from "../input/index.tsx";
import { PickerField } from "../picker/index.tsx";
import { ListField } from "../picker-list/index.tsx";
import { SegmentsField } from "../picker-segments/index.tsx";
import { RowBase } from "../row/index.tsx";
import { SwitchField } from "../switch/index.tsx";
import { type FormFrameProps, useFormBar } from "./base.tsx";
import type { FormProps } from "./index.tsx";
import { SavedSecret } from "./saved.tsx";

const VALUE = "min-w-0 wrap-anywhere";

interface DerivedFrame {
	frame: FormFrameProps;
	outer: readonly unknown[];
	clear: () => void;
}

interface NoFrame {
	frame?: undefined;
	outer?: undefined;
	clear: () => void;
}

/** The derivation of a form over its procedure: its fields, its bar and its read, as the structure a `Form`, a `Gate` or a `Sheet` draws. */
export function useDerivedForm<P extends Mutation>(
	props: FormProps<P>,
	stays: boolean,
	opens: boolean,
): DerivedFrame;
export function useDerivedForm<P extends Mutation>(
	props: FormProps<P> | undefined,
	stays: boolean,
	opens: boolean,
): DerivedFrame | NoFrame;
export function useDerivedForm<P extends Mutation>(
	props: FormProps<P> | undefined,
	stays: boolean,
	opens: boolean,
): DerivedFrame | NoFrame {
	const model = useFormModel<P, Offered<BarAct>, Empty>(props, stays, {
		toast,
	});
	if (!props || model.fields === undefined) return { clear: model.clear };
	const byField = model.commit === "field";
	const opening = opens ? model.fields[0]?.key : undefined;
	const drawn = (field: FieldModel) =>
		model.locked === undefined ? (
			<DerivedField
				key={field.key}
				model={field}
				opens={field.key === opening}
				field={{
					label: field.spec.label,
					description: field.description,
					error: field.error,
					optional: field.optional,
					change: field.change,
					split: byField,
					disabled: field.disabled,
					seek: field.seek,
					onLeave: field.leave,
				}}
			/>
		) : (
			<LockedField key={field.key} model={field} />
		);
	const { bar, commit, read } = model;
	const after = props.after?.(model.sent);
	const standing = {
		bar,
		commit,
		after,
		read,
		edited: model.edited,
		locked: model.locked,
		empty: props.empty,
	};
	return {
		outer: model.outer,
		clear: model.clear,
		frame: model.groups
			? {
					...standing,
					groups: model.groups.map((group) => ({
						...group,
						fields: group.fields.map(drawn),
					})),
				}
			: { ...standing, children: model.fields.map(drawn) },
	};
}

const wordsOf = (
	model: FieldModel,
	words: Words,
): Datum<string | undefined> => {
	const { value, pick, saved } = model;
	if (saved) return filled(words.savedEndsIn, { tail: saved.tail });
	const { options } = pick;
	const read = (held: Held | undefined, listed: PickOptions<string | null>) =>
		heldWords(held, listed, words);
	if (isSelection(value))
		return isSelection(options)
			? select([value, options], read)
			: value.select((held) => read(held, options));
	return isSelection(options)
		? options.select((listed) => read(value, listed))
		: read(value, options);
};

function LockedField({ model }: { model: FieldModel }) {
	const words = useWords();
	const said = wordsOf(model, words);
	const titled = (value: string | undefined): RowTitle =>
		value ?? { absent: words.none };
	return (
		<RowBase
			label={model.spec.label}
			title={isSelection(said) ? said.select(titled) : titled(said)}
			wrap
		/>
	);
}

function LockedValue(props: { said: Datum<string | undefined> }) {
	const words = useWords();
	const [read] = useSelections([props.said]);
	return (
		<span className={cn(text({ role: "body" }), VALUE)}>
			{read.painted ? <Painted role="phrase" /> : (read.value ?? words.none)}
		</span>
	);
}

function DerivedField({
	model,
	field,
	opens,
}: {
	model: FieldModel;
	field: FieldFacts;
	opens: boolean;
}) {
	const { derived, spec, value, set, commit, saved } = model;
	const words = useWords();
	const line = (value ?? "") as Datum<string>;
	const onText = (next: string) => set(next);
	const onCommit = commit && ((next: string) => commit(next));
	const done = commit ?? set;
	const typed = { value: line, onChange: onText, onCommit, autoFocus: opens };
	if (spec.locked !== undefined)
		return (
			<FieldAround field={{ ...field, disabled: false }}>
				<LockedValue said={wordsOf(model, words)} />
			</FieldAround>
		);
	switch (derived.control) {
		case "switch":
			return (
				<SwitchField
					field={field}
					checked={(value ?? false) as Datum<boolean>}
					onChange={(next) => done(next)}
				/>
			);
		case "prose":
		case "source":
		case "lines":
		case "json":
			return (
				<ProseField
					field={field}
					{...typed}
					budget={spec.budget}
					source={derived.control === "source" || derived.control === "json"}
				/>
			);
		case "code":
			return (
				<FieldAround field={field}>
					<Input
						label={spec.label}
						kind="code"
						length={derived.checks.minLength ?? 0}
						value={(value ?? "") as string}
						onChange={set}
						onComplete={onCommit}
					/>
				</FieldAround>
			);
		case "mono":
			return <InputField field={field} kind="source" {...typed} />;
		case "number":
			return <InputField field={field} kind="number" {...typed} />;
		case "secret":
			if (saved && !saved.replacing)
				return (
					<FieldAround field={field}>
						<SavedSecret
							tail={saved.tail}
							label={saved.label}
							onReplace={saved.replace}
							onRemove={saved.remove}
						/>
					</FieldAround>
				);
			return (
				<InputField
					field={field}
					kind="secret"
					{...typed}
					autoFocus={opens || saved?.replacing}
				/>
			);
		case "date":
			return <InputField field={field} kind="date" {...typed} />;
		case "file":
			return (
				<FieldAround field={field}>
					<Input
						label={spec.label}
						kind="file"
						value={(value ?? null) as PickedFile | null}
						onChange={(file) => {
							set(file);
							commit?.(file);
						}}
						accept={spec.accept ?? []}
					/>
				</FieldAround>
			);
		case "several":
		case "pick":
			return pickOf(model, field);
		default:
			return <InputField field={field} {...typed} />;
	}
}

function pickOf(model: FieldModel, field: FieldFacts) {
	const { derived, pick, value, said, set, commit } = model;
	const done = commit ?? set;
	const several = value as Datum<readonly string[] | undefined>;
	const chosen = isSelection(several)
		? several.select((held) => held ?? [])
		: (several ?? []);
	switch (pick.as) {
		case "list":
			return (
				<ListField
					field={field}
					options={pick.options}
					value={
						derived.control === "several"
							? chosen
							: (value as Datum<string | null>)
					}
					onChange={(next: string | string[]) => done(next)}
				/>
			);
		case "segments":
			return (
				<SegmentsField
					field={field}
					options={groupsOf(pick.options).flatMap((group) =>
						group.options.map(({ value, label }) => ({ value, label })),
					)}
					value={value as Datum<string>}
					onChange={(next) => done(next)}
				/>
			);
		case "several":
			return (
				<PickerField
					field={field}
					options={pick.options}
					placeholder={said.several}
					value={chosen}
					onChange={(next: string[]) => done(next)}
				/>
			);
		case "one":
			return (
				<PickerField<string | null>
					field={field}
					options={pick.options}
					placeholder={said.one}
					value={value as Datum<string | null>}
					onChange={(next: string | null) => done(next)}
				/>
			);
	}
}

/** A form that stands on its page (a `Form`, a `Gate`'s): its derivation, its frame over its read, its own touch state and its bar. Outside the package's exports. */
export function useStandingForm<P extends Mutation>(props: FormProps<P>) {
	const { frame: form, outer } = useDerivedForm(props, true, false);
	const frame = useFrame(form.read);
	const [touch] = useTouchState();
	const bar = useFormBar(form.bar, frame, outer);
	return { form, frame, touch, bar, guards: form.commit !== "field" };
}
