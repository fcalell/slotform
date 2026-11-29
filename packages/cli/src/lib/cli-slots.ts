import type { ScaffoldSpec } from "../ast/index.ts";
import type {
	BuildStep,
	DeployCheck,
	DeployStep,
	DevReadyTask,
	GeneratedFile,
	GuideEntry,
	LintPlugin,
	Phase,
	ProcessSpec,
	PromptSpec,
	WatcherSpec,
} from "../specs.ts";
import { type Contribution, type Slot, slot } from "./slots.ts";

const SOURCE = "cli";

const phaseOrder = { pre: 0, main: 1, post: 2 } satisfies Record<Phase, number>;

function comparePhaseOrder<T extends { phase: Phase }>(a: T, b: T): number {
	return phaseOrder[a.phase] - phaseOrder[b.phase];
}

export const cliSlots = {
	initPrompts: slot.list<PromptSpec>({ source: SOURCE, name: "initPrompts" }),
	initScaffolds: slot.list<ScaffoldSpec>({
		source: SOURCE,
		name: "initScaffolds",
		uniqueBy: (s) => s.target,
	}),
	initDeps: slot.map<string>({ source: SOURCE, name: "initDeps" }),
	initDevDeps: slot.map<string>({ source: SOURCE, name: "initDevDeps" }),
	packageJsonFields: slot.map<unknown>({
		source: SOURCE,
		name: "packageJsonFields",
	}),
	gitignore: slot.list<string>({ source: SOURCE, name: "gitignore" }),
	artifactFiles: slot.list<GeneratedFile>({
		source: SOURCE,
		name: "artifactFiles",
	}),
	guide: slot.list<GuideEntry>({
		source: SOURCE,
		name: "guide",
		sortBy: (a, b) => a.domain.localeCompare(b.domain),
	}),
	lintPlugins: slot.list<LintPlugin>({
		source: SOURCE,
		name: "lintPlugins",
		uniqueBy: (p) => p.path,
	}),
	lintIgnore: slot.list<string>({
		source: SOURCE,
		name: "lintIgnore",
		uniqueBy: (p) => p,
	}),
	postWrite: slot.list<() => Promise<void>>({
		source: SOURCE,
		name: "postWrite",
	}),
	devProcesses: slot.list<ProcessSpec>({
		source: SOURCE,
		name: "devProcesses",
		uniqueBy: (p) => p.name,
	}),
	devWatchers: slot.list<WatcherSpec>({
		source: SOURCE,
		name: "devWatchers",
		uniqueBy: (w) => w.name,
	}),
	devReadySetup: slot.list<DevReadyTask>({
		source: SOURCE,
		name: "devReadySetup",
		uniqueBy: (t) => t.name,
	}),
	buildSteps: slot.list<BuildStep>({
		source: SOURCE,
		name: "buildSteps",
		sortBy: comparePhaseOrder,
		uniqueBy: (s) => s.name,
	}),
	deployChecks: slot.list<DeployCheck>({
		source: SOURCE,
		name: "deployChecks",
	}),
	deploySteps: slot.list<DeployStep>({
		source: SOURCE,
		name: "deploySteps",
		sortBy: comparePhaseOrder,
		uniqueBy: (s) => s.name,
	}),
	removeFiles: slot.list<string>({ source: SOURCE, name: "removeFiles" }),
	removeDeps: slot.list<string>({ source: SOURCE, name: "removeDeps" }),
	removeDevDeps: slot.list<string>({ source: SOURCE, name: "removeDevDeps" }),
	tsconfigPaths: slot.map<string[]>({ source: SOURCE, name: "tsconfigPaths" }),
	tsconfigTypes: slot.list<string>({ source: SOURCE, name: "tsconfigTypes" }),
	workerTsconfig: slot.value<string>({
		source: SOURCE,
		name: "workerTsconfig",
		seed: () => "tsconfig.json",
	}),
} as const;

export function emitArtifact(
	path: string,
	source: Slot<string | null>,
): Contribution<GeneratedFile[]> {
	return cliSlots.artifactFiles.contribute(async (ctx) => {
		const content = await ctx.resolve(source);
		if (content === null) return undefined;
		return { path, content };
	});
}
