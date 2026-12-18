import type { ProviderSpec, TsExpression } from "./specs.ts";

/** Nests `inner` in the providers, the first outermost, each provider's siblings placed after what it wraps. Shared by every client target so one provider list composes the same tree on each. */
export function wrapInProviders(
	providers: ProviderSpec[],
	inner: TsExpression,
): TsExpression {
	return providers.reduceRight<TsExpression>(
		(wrapped, spec) => ({
			kind: "jsx",
			tag: spec.wrap.identifier,
			props: spec.wrap.props ?? [],
			children: [wrapped, ...(spec.siblings ?? [])],
		}),
		inner,
	);
}
