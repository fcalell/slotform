import {
	dedupeImports,
	type ProviderSpec,
	renderTsSourceFile,
	type TsExpression,
	type TsSourceFile,
} from "@slotform/cli/ast";
import type { CodegenEntryPayload, NamedImport } from "../types.ts";

export function aggregateEntry(payload: CodegenEntryPayload): string | null {
	if (!payload.mount) return null;

	const importsBlock = renderTsSourceFile({
		imports: dedupeImports([...payload.imports, ...payload.mount.imports]),
		statements: [],
	}).trimEnd();
	return `${importsBlock}\n\n${payload.mount.body}\n`;
}

export function aggregateProviders(providers: ProviderSpec[]): string | null {
	if (providers.length === 0) return null;

	let inner: TsExpression = {
		kind: "member",
		object: { kind: "identifier", name: "props" },
		property: "children",
	};
	for (let i = providers.length - 1; i >= 0; i--) {
		const spec = providers[i];
		if (!spec) continue;
		const children: TsExpression[] =
			spec.siblings && spec.siblings.length > 0
				? [inner, ...spec.siblings]
				: [inner];
		inner = {
			kind: "jsx",
			tag: spec.wrap.identifier,
			props: (spec.wrap.props ?? []).map((p) => ({
				name: p.name,
				value: p.value,
			})),
			children,
		};
	}

	const spec: TsSourceFile = {
		imports: dedupeImports([
			{ source: "react", named: ["ReactNode"], typeOnly: true },
			...providers.flatMap((s) => s.imports),
		]),
		statements: [
			{
				kind: "export-default",
				value: {
					kind: "arrow",
					params: [
						{
							name: "props",
							type: {
								kind: "object",
								members: [
									{
										name: "children",
										type: { kind: "reference", name: "ReactNode" },
									},
								],
							},
						},
					],
					body: inner,
				},
			},
		],
	};

	return renderTsSourceFile(spec);
}

export function rootRoute(context: NamedImport | null): string {
	if (context === null)
		return [
			'import { createRootRoute, Outlet } from "@tanstack/react-router";',
			"",
			"export const Route = createRootRoute({ component: Outlet });",
			"",
		].join("\n");
	return [
		`import type { ${context.name} } from ${JSON.stringify(context.source)};`,
		'import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";',
		"",
		`export const Route = createRootRouteWithContext<ReturnType<typeof ${context.name}>>()({`,
		"\tcomponent: Outlet,",
		"});",
		"",
	].join("\n");
}
