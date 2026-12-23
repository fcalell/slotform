import type { PromptContext } from "./lib/create-plugin.ts";

export interface GeneratedFile {
	path: string;
	content: string;
	/** Another tool also writes this file from the same sources, as the router's dev plugin does its route tree, so its bytes are never someone's edit. */
	rewritten?: boolean;
}

export interface LintPlugin {
	path: string;
	includes: string[];
}

export interface GuideEntry {
	domain: string;
	package: string;
	page: string;
	trigger: string;
}

export type ProcessRestartPolicy = "never" | "on-crash" | "always";

export interface ProcessSpec {
	name: string;
	command: string;
	args: string[];
	defaultPort?: number;
	readyPattern?: RegExp;
	/** Origins this process forwards requests to: `slotform dev` launches it once the dev processes listening there are ready. */
	proxiesTo?: string[];
	env?: Record<string, string>;
	restart?: ProcessRestartPolicy;
	maxRestarts?: number;
	onExit?(event: ProcessExit): { restart: boolean } | undefined;
}

export interface ProcessExit {
	code: number | null;
	signal: NodeJS.Signals | null;
	restartAttempt: number;
	portInUse: boolean;
	detectedPort: number | null;
	stderrTail: string;
}

/** A file or folder `slotform dev` watches, by its path from the app's root; it may not exist yet. With `onEdit`, each burst of changes under it runs that. Without, a file added or removed under it generates the project again. */
export interface WatcherSpec {
	name: string;
	path: string;
	onEdit?: () => void | Promise<void>;
}

export type Phase = "pre" | "main" | "post";

export type BuildStep =
	| {
			name: string;
			phase: Phase;
			exec: { command: string; args: string[]; cwd?: string };
	  }
	| { name: string; phase: Phase; run: () => Promise<void> };

export interface DeployTarget {
	environment: string | null;
}

export interface DeployStep {
	name: string;
	phase: Phase;
	run(target: DeployTarget): Promise<void>;
}

export interface DeployPlan {
	description: string;
	items: { label: string; detail?: string }[];
}

export interface DeployCheck {
	plugin: string;
	review(target: DeployTarget): Promise<DeployPlan | undefined>;
}

export interface PromptAskContext {
	prompt: PromptContext;
	plugins: readonly string[];
}

/** Questions `init` and `add` ask for a plugin's options. `joins` names plugins whose later arrival asks this spec again of the already configured plugin, its answers merged into that plugin's call in `slotform.config.ts`, as auth asks whether the phone signs in when expo joins. A plugin may contribute several specs; their answers merge. */
export interface PromptSpec {
	plugin: string;
	joins?: readonly string[];
	ask: (
		ctx: PromptAskContext,
		priors: Record<string, unknown>,
	) => Promise<Record<string, unknown>>;
}

/** A prerequisite `slotform dev` runs after generating and before it starts any dev process, such as bringing the local database to the schema. A failure stops `slotform dev`. */
export interface DevSetupTask {
	name: string;
	run: () => Promise<void>;
}
