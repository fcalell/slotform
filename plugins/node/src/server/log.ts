export interface ServiceLogger {
	info(message: string): void;
	error(message: string): void;
}

export const READY_LINE = "slotform node: listening on";
