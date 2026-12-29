import {
	dedupeImports,
	type ProviderSpec,
	renderTsSourceFile,
	type TsImportSpec,
	type TsSourceFile,
	wrapInProviders,
} from "@slotform/cli/ast";
import type {
	CodegenEntryPayload,
	Mount,
	NamedImport,
	ReactOptions,
} from "../types.ts";

export function aggregateEntry(payload: CodegenEntryPayload): string | null {
	if (!payload.mount) return null;

	const importsBlock = renderTsSourceFile({
		imports: dedupeImports([...payload.imports, ...payload.mount.imports]),
		statements: [],
	}).trimEnd();
	return `${importsBlock}\n\n${payload.mount.body}\n`;
}

export function aggregateProviders(providers: ProviderSpec[]): string {
	const inner = wrapInProviders(providers, {
		kind: "member",
		object: { kind: "identifier", name: "props" },
		property: "children",
	});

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

export function routerMount({
	bindings,
	context,
	options,
	appName,
}: {
	bindings: TsImportSpec[];
	context: NamedImport | null;
	options: ReactOptions;
	appName: string;
}): Mount {
	const isStatic = options.rendering === "static";
	const imports: TsImportSpec[] = [
		...bindings,
		{ source: "react", named: ["StrictMode"] },
		{
			source: "react-dom/client",
			named: isStatic ? ["createRoot", "hydrateRoot"] : ["createRoot"],
		},
		...(context ? [{ source: context.source, named: [context.name] }] : []),
		{
			source: "@tanstack/react-router",
			named: isStatic
				? ["createRouter", "RouterProvider", "HeadContent"]
				: ["createRouter", "RouterProvider"],
		},
		{ source: "./routeTree.gen.ts", named: ["routeTree"] },
		{ source: "./virtual-providers.tsx", default: "Providers" },
	];
	const calls = bindings.flatMap((spec) =>
		"named" in spec
			? spec.named.map((n) => `${typeof n === "string" ? n : n.alias}(router);`)
			: [],
	);
	const router = [
		"const router = createRouter({",
		"\trouteTree,",
		"\tdefaultPreloadStaleTime: 0,",
		...(context ? ["\tcontext: undefined as never,"] : []),
		...(isStatic
			? [
					'\ttrailingSlash: "always",',
					"\tInnerWrap: ({ children }) => <><HeadContent />{children}</>,",
				]
			: []),
		"});",
		...calls,
	];
	const target = `const target = document.getElementById("app");
if (!target) throw new Error("Missing #app in the HTML shell");`;
	if (!isStatic)
		return {
			imports,
			body: `${router.join("\n")}

function App() {
	return <RouterProvider router={router}${context ? ` context={${context.name}()}` : ""} />;
}

${target}
createRoot(target).render(<StrictMode><Providers><App /></Providers></StrictMode>);`,
		};
	imports.push({
		source: "@tanstack/react-router/ssr/client",
		named: ["RouterClient"],
	});
	const defaults = [
		{ title: options.title ?? appName },
		...(options.description
			? [{ name: "description", content: options.description }]
			: []),
	];
	return {
		imports,
		body: `export const lang = ${JSON.stringify(options.lang ?? "en")};
const rootHead = routeTree.options.head;
routeTree.update({
	head: async (ctx) => {
		const head = await rootHead?.(ctx);
		return { ...head, meta: [...${JSON.stringify(defaults)}, ...(head?.meta ?? [])] };
	},
});

export function createAppRouter() {
	${router.join("\n\t")}
	return router;
}

function App({ router, Router }: { router: ReturnType<typeof createAppRouter>; Router: typeof RouterClient }) {
	${context ? `router.update({ context: ${context.name}() });\n\t` : ""}return <Router router={router} />;
}

export function Page(props: Parameters<typeof App>[0]) {
	return <StrictMode><Providers><App {...props} /></Providers></StrictMode>;
}

if (!import.meta.env.SSR) {
	${target.replaceAll("\n", "\n\t")}
	const router = createAppRouter();
	if (import.meta.env.DEV) createRoot(target).render(<Page router={router} Router={RouterProvider} />);
	else hydrateRoot(target, <Page router={router} Router={RouterClient} />);
}`,
	};
}
