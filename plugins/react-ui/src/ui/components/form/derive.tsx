import type { Option, PickedFile } from "@slotform/ui-core/descriptors";
import { heldPick, type ProcedureCall } from "@slotform/ui-core/form";
import { type FieldModel, useFormModel } from "@slotform/ui-core/react/form";
import { useFrame } from "@slotform/ui-core/react/read";
import { useTouchState } from "@slotform/ui-core/react/touched";
import { type Datum, isSelection } from "@slotform/ui-core/read";
import type { Act } from "../../lib/act.ts";
import type { Empty } from "../../lib/empty.tsx";
import { toast } from "../../lib/toast.ts";
import { FieldAround, type FieldFacts } from "../form-field/index.tsx";
import { Input, InputField, ProseField } from "../input/index.tsx";
import { PickerField } from "../picker/index.tsx";
import { ListField } from "../picker-list/index.tsx";
import { SegmentsField } from "../picker-segments/index.tsx";
import { SwitchField } from "../switch/index.tsx";
import { type FormFrameProps, useFormBar } from "./base.tsx";
import type { FormProps } from "./index.tsx";
import { SavedSecret } from "./saved.tsx";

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
export function useDerivedForm<P extends ProcedureCall>(
	props: FormProps<P>,
	stays: boolean,
	opens: boolean,
): DerivedFrame;
export function useDerivedForm<P extends ProcedureCall>(
	props: FormProps<P> | undefined,
	stays: boolean,
	opens: boolean,
): DerivedFrame | NoFrame;
export function useDerivedForm<P extends ProcedureCall>(
	props: FormProps<P> | undefined,
	stays: boolean,
	opens: boolean,
): DerivedFrame | NoFrame {
	const model = useFormModel<P, Act, Empty>(props, stays, { toast });
	if (!props || model.fields === undefined) return { clear: model.clear };
	const byField = model.commit === "field";
	const opening = opens ? model.fields[0]?.key : undefined;
	const drawn = (field: FieldModel) => (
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
	);
	const { bar, commit, read } = model;
	const after = props.after?.(model.sent);
	const standing = {
		bar,
		commit,
		after,
		read,
		edited: model.edited,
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

function DerivedField({
	model,
	field,
	opens,
}: {
	model: FieldModel;
	field: FieldFacts;
	opens: boolean;
}) {
	const { derived, spec, value, options, set, commit, said, saved } = model;
	const text = (value ?? "") as Datum<string>;
	const onText = (next: string) => set(next);
	const onCommit = commit && ((next: string) => commit(next));
	const done = commit ?? set;
	const typed = { value: text, onChange: onText, onCommit, autoFocus: opens };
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
			if (spec.control === "list")
				return (
					<ListField
						field={field}
						options={listedOf(options)}
						value={value as Datum<readonly string[]>}
						onChange={(next: string[]) => done(next)}
					/>
				);
			return (
				<PickerField
					field={field}
					options={listedOf(options)}
					placeholder={said.several}
					value={value as Datum<readonly string[]>}
					onChange={(next: string[]) => done(next)}
				/>
			);
		case "pick":
			return pickOf(model, field, value as Datum<string | null>);
		default:
			return spec.options ? (
				pickOf(
					model,
					field,
					(isSelection(value) ? value.at(heldPick) : heldPick(value)) as Datum<
						string | null
					>,
				)
			) : (
				<InputField field={field} {...typed} />
			);
	}
}

const listedOf = (options: FieldModel["options"]) =>
	options as readonly Option<string>[];

function pickOf(
	model: FieldModel,
	field: FieldFacts,
	value: Datum<string | null>,
) {
	const { spec, options, said, set, commit } = model;
	const done = commit ?? set;
	const onChange = (next: string | null) => done(next);
	if (spec.control === "list")
		return (
			<ListField
				field={field}
				options={listedOf(options)}
				value={value}
				onChange={onChange}
			/>
		);
	if (spec.control === "segments")
		return (
			<SegmentsField
				field={field}
				options={listedOf(options).map(({ value, label }) => ({
					value,
					label,
				}))}
				value={value as Datum<string>}
				onChange={onChange}
			/>
		);
	return (
		<PickerField<string | null>
			field={field}
			options={options}
			placeholder={said.one}
			value={value}
			onChange={onChange}
		/>
	);
}

/** A form that stands on its page (a `Form`, a `Gate`'s): its derivation, its frame over its read, its own touch state and its bar. Outside the package's exports. */
export function useStandingForm<P extends ProcedureCall>(props: FormProps<P>) {
	const { frame: form, outer } = useDerivedForm(props, true, false);
	const frame = useFrame(form.read);
	const [touch] = useTouchState();
	const bar = useFormBar(form.bar, frame, outer);
	return { form, frame, touch, bar, guards: form.commit !== "field" };
}
