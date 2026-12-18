export interface GeneratedFile {
	path: string;
	content: string;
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

export interface WatcherSpec {
	name: string;
	paths: string;
	ignore?: string[];
	debounce?: number;
	handler: (
		path: string,
		type: "add" | "unlink" | "change",
	) => void | Promise<void>;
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

export interface DeployCheck {
	plugin: string;
	description: string;
	items: { label: string; detail?: string }[];
	action: () => Promise<void>;
}

export interface PromptSpec {
	plugin: string;
	ask: (
		ctx: unknown,
		priors: Record<string, unknown>,
	) => Promise<Record<string, unknown>>;
}

export interface DevReadyTask {
	name: string;
	run: () => Promise<void>;
}
