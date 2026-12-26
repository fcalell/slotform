import type { Option, OptionGroup } from "./descriptors.ts";

/** A picker's options, flat or in groups. */
export type PickOptions<V extends string | null> =
	readonly Option<V>[] | readonly OptionGroup<V>[];

/** The options as runs under their group labels; a flat list is one unlabelled run. */
export function groupsOf<V extends string | null>(
	options: PickOptions<V>,
): readonly OptionGroup<V>[] {
	return isGrouped<Option<V>, OptionGroup<V>>(options)
		? options
		: [{ options }];
}

/** Whether options stand under group labels: the first is a group, with options of its own. */
export function isGrouped<O extends object, G extends { options: unknown }>(
	options: readonly O[] | readonly G[],
): options is readonly G[] {
	const first = options[0];
	return first !== undefined && "options" in first;
}
