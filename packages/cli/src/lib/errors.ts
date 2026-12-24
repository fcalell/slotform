import type { ValidationError } from "../config.ts";

export class SlotformError extends Error {
	readonly code: string;
	constructor(message: string, code: string) {
		super(message);
		this.code = code;
		this.name = "SlotformError";
	}
}

export class ConfigLoadError extends SlotformError {
	readonly cause?: unknown;
	constructor(message: string, cause?: unknown) {
		super(message, "CONFIG_LOAD");
		this.cause = cause;
		this.name = "ConfigLoadError";
	}
}

export class ProjectError extends SlotformError {
	readonly errors: readonly ValidationError[];
	constructor(errors: readonly ValidationError[]) {
		super(
			[
				`The project does not resolve (${errors.length} problem${errors.length === 1 ? "" : "s"}):`,
				...errors.map(
					(e) =>
						`  [${e.plugin}] ${e.message}${e.chain ? ` (${e.chain.join(" -> ")})` : ""}${e.fix ? `\n    ${e.fix}` : ""}`,
				),
			].join("\n"),
			"PROJECT_INVALID",
		);
		this.errors = errors;
		this.name = "ProjectError";
	}
}

export class CancelledError extends SlotformError {
	constructor(message = "Cancelled.") {
		super(message, "CANCELLED");
		this.name = "CancelledError";
	}
}

export class DeclinedError extends SlotformError {
	constructor() {
		super("Declined: nothing was done.", "DECLINED");
		this.name = "DeclinedError";
	}
}

export class StepFailedError extends SlotformError {
	constructor(step: string, command: string, ending: string) {
		super(`Step "${step}" (${command}) failed: ${ending}.`, "STEP_FAILED");
		this.name = "StepFailedError";
	}
}

export class MissingPluginError extends SlotformError {
	constructor(pluginName: string, message?: string) {
		super(
			message ?? `Plugin "${pluginName}" is not available.`,
			"MISSING_PLUGIN",
		);
		this.name = "MissingPluginError";
	}
}
