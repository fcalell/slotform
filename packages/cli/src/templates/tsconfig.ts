import { GENERATED_DIR } from "../lib/generated-dir.ts";

interface TsconfigLayout {
	web: boolean;
	native: boolean;
	worker: boolean;
	node: boolean;
}

export function tsconfigLayout(plugins: readonly string[]): TsconfigLayout {
	return {
		web: plugins.includes("vite"),
		native: plugins.includes("expo"),
		worker: plugins.includes("api") || plugins.includes("db"),
		node: plugins.includes("node") && !plugins.includes("cloudflare"),
	};
}

export function isSplit(layout: TsconfigLayout): boolean {
	return layout.worker && (layout.native || layout.web);
}

export function extendsNodeTsx(layout: TsconfigLayout): boolean {
	return isSplit(layout) || !(layout.web || layout.native);
}

export function workerTsconfig(layout: TsconfigLayout): string {
	return isSplit(layout) ? "tsconfig.worker.json" : "tsconfig.json";
}

const WORKER_FILES = [
	`${GENERATED_DIR}/worker.ts`,
	`${GENERATED_DIR}/operations.ts`,
];

interface TsconfigOptions extends TsconfigLayout {
	procedurePaths: Record<string, string[]>;
	nativeTypes: string[];
}

export function tsconfigTemplate(
	options: TsconfigOptions,
): Array<[string, string]> {
	if (isSplit(options)) {
		const base = options.native ? nativeApp(options.nativeTypes) : webApp();
		return [
			["tsconfig.json", render(SOLUTION)],
			["tsconfig.app.json", render(appProject(base, options.node))],
			["tsconfig.worker.json", render(workerProject(options))],
		];
	}
	if (options.native) {
		return [["tsconfig.json", render(nativeApp(options.nativeTypes))]];
	}

	const single = {
		extends: options.web
			? "@slotform/typescript-config/web-vite.json"
			: "@slotform/typescript-config/node-tsx.json",
		compilerOptions: options.worker
			? { paths: options.procedurePaths }
			: undefined,
		include: [
			"src",
			`${GENERATED_DIR}/*.d.ts`,
			...(options.worker ? WORKER_FILES : []),
		],
	};
	return [["tsconfig.json", render(single)]];
}

const SOLUTION = {
	files: [],
	references: [
		{ path: "./tsconfig.app.json" },
		{ path: "./tsconfig.worker.json" },
	],
};

interface Project {
	extends: string;
	compilerOptions: Record<string, unknown>;
	include: string[];
	exclude?: string[];
	references?: Array<{ path: string }>;
}

function appProject(config: Project, node: boolean): Project {
	return {
		...config,
		compilerOptions: {
			...config.compilerOptions,
			noEmit: true,
			declaration: false,
			declarationMap: false,
			disableSourceOfProjectReferenceRedirect: true,
			tsBuildInfoFile: "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
		},
		exclude: node ? ["src/worker", "src/server"] : ["src/worker"],
		references: [{ path: "./tsconfig.worker.json" }],
	};
}

function workerProject(options: TsconfigOptions): Project {
	return {
		extends: "@slotform/typescript-config/node-tsx.json",
		compilerOptions: {
			...(options.node ? {} : { types: [] }),
			paths: options.procedurePaths,
			composite: true,
			incremental: true,
			noEmit: false,
			emitDeclarationOnly: true,
			declarationMap: true,
			outDir: `./${GENERATED_DIR}/types`,
			tsBuildInfoFile: `./${GENERATED_DIR}/types/tsconfig.worker.tsbuildinfo`,
		},
		include: [
			"src/worker",
			"src/schema",
			"src/shared",
			...WORKER_FILES,
			...(options.node
				? ["src/server"]
				: [`${GENERATED_DIR}/worker-configuration.d.ts`]),
		],
	};
}

function webApp(): Project {
	return {
		extends: "@slotform/typescript-config/web-vite.json",
		compilerOptions: {},
		include: ["src", `${GENERATED_DIR}/routes.d.ts`],
	};
}

function nativeApp(types: string[]): Project {
	return {
		extends: "expo/tsconfig.base",
		compilerOptions: {
			noEmit: true,
			strict: true,
			noUncheckedIndexedAccess: true,
			jsxImportSource: "react",
			types,
		},
		include: [
			"src",
			`${GENERATED_DIR}/entry.tsx`,
			`${GENERATED_DIR}/routes.d.ts`,
			`${GENERATED_DIR}/expo-env.d.ts`,
		],
	};
}

function render(config: unknown): string {
	return `${JSON.stringify(config, null, "\t")}\n`;
}
