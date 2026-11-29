export interface QueryListeners {
	online?: (set: (online: boolean) => void) => () => void;
	focus?: (set: (focused: boolean) => void) => () => void;
}
