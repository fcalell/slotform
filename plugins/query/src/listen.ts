import type { QueryListeners } from "@slotform/ui-core/listen";
import { focusManager, onlineManager } from "@tanstack/react-query";

const windowOnline: NonNullable<QueryListeners["online"]> = (set) => {
	if (typeof window === "undefined" || !window.addEventListener) {
		return () => {};
	}
	const on = () => set(true);
	const off = () => set(false);
	window.addEventListener("online", on, false);
	window.addEventListener("offline", off, false);
	return () => {
		window.removeEventListener("online", on);
		window.removeEventListener("offline", off);
	};
};

const windowFocus: NonNullable<QueryListeners["focus"]> = (set) => {
	if (typeof window === "undefined" || !window.addEventListener) {
		return () => {};
	}
	const on = () => (set as () => void)();
	window.addEventListener("visibilitychange", on, false);
	return () => window.removeEventListener("visibilitychange", on);
};

export function listenQueries(listen: QueryListeners): () => void {
	if (listen.online) onlineManager.setEventListener(listen.online);
	if (listen.focus) focusManager.setEventListener(listen.focus);
	return () => {
		if (listen.online) onlineManager.setEventListener(windowOnline);
		if (listen.focus) focusManager.setEventListener(windowFocus);
	};
}
