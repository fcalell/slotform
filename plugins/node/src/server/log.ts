export interface ServiceLogger {
	info(message: string): void;
	error(message: string): void;
}

export const consoleLog: ServiceLogger = {
	info: (message) => console.log(message),
	error: (message) => console.error(message),
};

export const READY_LINE = "slotform node: ready";
