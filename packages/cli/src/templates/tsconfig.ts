import { z } from "zod";
import { SlotformError } from "../lib/errors.ts";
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

export interface TsconfigFile {
	target: string;
	content: string;
	amend?: (current: string) => string | null;
}

export function tsconfigFiles(
	options: TsconfigOptions,
	existing: string | null,
): TsconfigFile[] {
	if (isSplit(options)) {
		const base = options.native ? nativeApp(options.nativeTypes) : webApp();
		const worker = workerProject(options);
		const own =
			existing === null || isSolution(existing) ? {} : ownOptions(existing);
		return [
			{
				target: "tsconfig.json",
				content: render(SOLUTION),
				amend: (current) => {
					if (isSolution(current)) return null;
					readProject(
						current,
						`tsconfig.json is not plain JSON in the shape Slotform writes, so it cannot become the solution of the app and worker projects; move its settings into tsconfig.app.json by hand, make it ${JSON.stringify(SOLUTION)}, and run the command again.`,
					);
					return render(SOLUTION);
				},
			},
			{
				target: "tsconfig.app.json",
				content: render(
					appProject(
						{ ...base, compilerOptions: { ...own, ...base.compilerOptions } },
						options.node,
					),
				),
			},
			{
				target: "tsconfig.worker.json",
				content: render(worker),
				amend: (current) =>
					withRequired(current, "tsconfig.worker.json", worker),
			},
		];
	}
	const single = options.native
		? nativeApp(options.nativeTypes)
		: singleProject(options);
	return [
		{
			target: "tsconfig.json",
			content: render(single),
			amend: (current) =>
				isSolution(current)
					? null
					: withRequired(current, "tsconfig.json", single),
		},
	];
}

const SOLUTION = {
	files: [],
	references: [
		{ path: "./tsconfig.app.json" },
		{ path: "./tsconfig.worker.json" },
	],
};

function isSolution(current: string): boolean {
	return SOLUTION.references.every(({ path }) =>
		current.includes(JSON.stringify(path)),
	);
}

interface Project {
	extends: string;
	compilerOptions?: {
		paths?: Record<string, string[]>;
		types?: string[];
		[option: string]: unknown;
	};
	include: string[];
	exclude?: string[];
	references?: Array<{ path: string }>;
}

const projectSchema = z.looseObject({
	compilerOptions: z
		.looseObject({
			paths: z.record(z.string(), z.array(z.string())).optional(),
			types: z.array(z.string()).optional(),
		})
		.optional(),
	include: z.array(z.string()).optional(),
});

function withRequired(
	current: string,
	file: string,
	wanted: Project,
): string | null {
	const paths = wanted.compilerOptions?.paths ?? {};
	const types = wanted.compilerOptions?.types ?? [];
	const missing = [...wanted.include, ...Object.keys(paths), ...types].filter(
		(entry) => !current.includes(JSON.stringify(entry)),
	);
	if (missing.length === 0) return null;
	const parsed = readProject(
		current,
		`${file} is not plain JSON in the shape Slotform writes, so it cannot gain ${missing.join(", ")}; add them to it by hand and run the command again.`,
	);
	const options = parsed.compilerOptions ?? {};
	const include = parsed.include ?? [];
	return render({
		...parsed,
		compilerOptions: {
			...options,
			...(Object.keys(paths).length > 0
				? { paths: { ...paths, ...options.paths } }
				: {}),
			...(types.length > 0
				? { types: [...new Set([...(options.types ?? []), ...types])] }
				: {}),
		},
		include: [
			...include,
			...wanted.include.filter((entry) => !include.includes(entry)),
		],
	});
}

function ownOptions(current: string): Record<string, unknown> {
	const parsed = projectSchema.safeParse(parseJson(current));
	const own = { ...(parsed.success ? parsed.data.compilerOptions : {}) };
	delete own.paths;
	return own;
}

function readProject(
	text: string,
	refusal: string,
): z.infer<typeof projectSchema> {
	const parsed = projectSchema.safeParse(parseJson(text));
	if (!parsed.success) throw new SlotformError(refusal, "TSCONFIG_UNREADABLE");
	return parsed.data;
}

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return undefined;
	}
}

function singleProject(options: TsconfigOptions): Project {
	return {
		extends: options.web
			? "@slotform/typescript-config/web-vite.json"
			: "@slotform/typescript-config/node-tsx.json",
		...(options.worker
			? { compilerOptions: { paths: options.procedurePaths } }
			: {}),
		include: [
			"src",
			`${GENERATED_DIR}/*.d.ts`,
			...(options.worker ? WORKER_FILES : []),
		],
	};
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
		include: [
			"src",
			`${GENERATED_DIR}/routes.d.ts`,
			`${GENERATED_DIR}/vite-env.d.ts`,
		],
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
