export type Kind =
	"text" | "boolean" | "integer" | "moment" | "strings" | "json";

interface Reference {
	table: string;
	column: string;
	onDelete?: "cascade" | "set null";
}

interface FieldSpec {
	readonly kind: Kind;
	readonly column: string;
	readonly key?: true;
	readonly required?: true;
	readonly unique?: true;
	readonly initial?: string | number | boolean;
	readonly emptyList?: true;
	readonly now?: true;
	readonly touched?: true;
	readonly generated?: () => string;
	readonly references?: Reference;
}

export class Field<
	TKind extends Kind = Kind,
	TRequired extends boolean = boolean,
	TDefault extends boolean = boolean,
	TKey extends boolean = boolean,
> {
	declare readonly _: {
		kind: TKind;
		required: TRequired;
		default: TDefault;
		key: TKey;
	};
	readonly spec: FieldSpec;

	constructor(spec: FieldSpec) {
		this.spec = spec;
	}

	key(): Field<TKind, true, TDefault, true> {
		return new Field({ ...this.spec, key: true });
	}

	required(): Field<TKind, true, TDefault, TKey> {
		return new Field({ ...this.spec, required: true });
	}

	unique(): Field<TKind, TRequired, TDefault, TKey> {
		return new Field({ ...this.spec, unique: true });
	}

	initially(
		value: string | number | boolean,
	): Field<TKind, TRequired, true, TKey> {
		return new Field({ ...this.spec, initial: value });
	}

	emptyList(): Field<TKind, TRequired, true, TKey> {
		return new Field({ ...this.spec, emptyList: true });
	}

	now(): Field<TKind, TRequired, true, TKey> {
		return new Field({ ...this.spec, now: true });
	}

	touched(): Field<TKind, TRequired, true, TKey> {
		return new Field({ ...this.spec, touched: true });
	}

	generated(make: () => string): Field<TKind, TRequired, true, TKey> {
		return new Field({ ...this.spec, generated: make });
	}

	references(
		table: string,
		column: string,
		onDelete?: Reference["onDelete"],
	): Field<TKind, TRequired, TDefault, TKey> {
		return new Field({
			...this.spec,
			references: { table, column, onDelete },
		});
	}
}

const field =
	<const TKind extends Kind>(kind: TKind) =>
	(column: string): Field<TKind, false, false, false> =>
		new Field({ kind, column });

export const text = field("text");
export const boolean = field("boolean");
export const integer = field("integer");
export const moment = field("moment");
export const strings = field("strings");
export const json = field("json");

interface IndexSpec {
	readonly name: string;
	readonly fields: readonly string[];
	readonly unique?: true;
}

/** One auth table as every database keeps it; each dialect's builder gives it its columns, indexes and references. */
export interface TableSpec<
	TName extends string = string,
	TFields extends Record<string, Field> = Record<string, Field>,
> {
	readonly name: TName;
	readonly fields: TFields;
	readonly indexes: readonly IndexSpec[];
}

export function table<
	const TName extends string,
	TFields extends Record<string, Field>,
>(
	name: TName,
	fields: TFields,
	indexes: readonly (Omit<IndexSpec, "fields"> & {
		fields: readonly (keyof TFields & string)[];
	})[] = [],
): TableSpec<TName, TFields> {
	return { name, fields, indexes };
}

export type Tables = Record<string, TableSpec>;
