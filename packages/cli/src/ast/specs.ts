export type TsImportSpec =
	| { source: string; default: string; typeOnly?: boolean }
	| {
			source: string;
			named: Array<string | { name: string; alias: string }>;
			typeOnly?: boolean;
	  }
	| { source: string; namespace: string }
	| { source: string; sideEffect: true };

export type TsExpression =
	| { kind: "string"; value: string }
	| { kind: "number"; value: number }
	| { kind: "boolean"; value: boolean }
	| { kind: "null" }
	| { kind: "undefined" }
	| { kind: "identifier"; name: string }
	| { kind: "member"; object: TsExpression; property: string }
	| {
			kind: "call";
			callee: TsExpression;
			args: TsExpression[];
			typeArgs?: TsTypeRef[];
	  }
	| { kind: "new"; callee: TsExpression; args: TsExpression[] }
	| {
			kind: "object";
			properties: Array<{
				key: string;
				value: TsExpression;
				shorthand?: boolean;
			}>;
	  }
	| { kind: "array"; items: TsExpression[] }
	| {
			kind: "arrow";
			params: Array<{ name: string; type?: TsTypeRef }>;
			body: TsExpression | TsStatement[];
			async?: boolean;
	  }
	| { kind: "as"; expression: TsExpression; type: TsTypeRef }
	| {
			kind: "jsx";
			tag: string;
			props: Array<{ name: string; value?: TsExpression }>;
			children: Array<TsExpression | { kind: "text"; value: string }>;
			selfClosing?: boolean;
	  };

export type TsTypeRef =
	| { kind: "reference"; name: string; args?: TsTypeRef[] }
	| {
			kind: "object";
			members: Array<{
				name: string;
				type: TsTypeRef;
				optional?: boolean;
				readonly?: boolean;
			}>;
	  }
	| { kind: "array"; element: TsTypeRef };

export type TsStatement =
	| {
			kind: "const";
			name: string;
			value: TsExpression;
			type?: TsTypeRef;
			exported?: boolean;
	  }
	| {
			kind: "let";
			name: string;
			value?: TsExpression;
			type?: TsTypeRef;
			exported?: boolean;
	  }
	| { kind: "export-default"; value: TsExpression }
	| { kind: "export-type"; name: string; type: TsTypeRef }
	| { kind: "export-type-ref"; source: string; names: string[] }
	| {
			kind: "interface";
			name: string;
			members: Array<{ name: string; type: TsTypeRef; optional?: boolean }>;
			extends?: string[];
			exported?: boolean;
	  }
	| { kind: "expression"; value: TsExpression };

export type TsSourceFile = {
	imports: TsImportSpec[];
	statements: TsStatement[];
};

export type TomlValue =
	| string
	| number
	| boolean
	| TomlValue[]
	| { [key: string]: TomlValue };

export type TomlDocument = {
	root: Record<string, TomlValue>;
	arrayTables: Array<{ path: string[]; entries: Record<string, TomlValue> }>;
};

export type HtmlInjection =
	| {
			kind: "script";
			src: string;
			type?: "module" | "text/javascript";
			async?: boolean;
			defer?: boolean;
	  }
	| {
			kind: "link";
			rel: string;
			href: string;
			as?: string;
			crossorigin?: string;
			media?: string;
			type?: string;
	  }
	| { kind: "meta"; name?: string; property?: string; content: string }
	| { kind: "title"; value: string }
	| { kind: "html-attr"; name: string; value: string };

export type HtmlDocument = {
	shellSource: URL;
	head: HtmlInjection[];
	bodyEnd: HtmlInjection[];
};

/** A file a plugin writes once for the app to own. `amend` returns the content an existing copy needs for the plugins now configured, or null when it needs nothing, as a schema that must re-export a newly added plugin's tables. */
export type ScaffoldSpec = (
	| { source: URL; content?: never }
	| { content: string; source?: never }
) & {
	target: string;
	plugin: string;
	amend?: (current: string) => string | null;
};

export type TsJsxExpression = Extract<TsExpression, { kind: "jsx" }>;

/** A provider a client target wraps the app in: `order` places it, lowest outermost, and no two providers of one target share an order. */
export type ProviderSpec = {
	imports: TsImportSpec[];
	wrap: {
		identifier: string;
		props?: Array<{ name: string; value: TsExpression }>;
	};
	siblings?: TsJsxExpression[];
	order: number;
};

export type MiddlewareSpec = {
	imports: TsImportSpec[];
	call: TsExpression;
	phase:
		| "before-cors"
		| "after-cors"
		| "before-routes"
		| "after-routes"
		| "after-context";
	order: number;
};
