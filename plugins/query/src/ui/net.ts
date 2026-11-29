import type { QueryListeners } from "@slotform/ui-core/listen";
import { addNetworkStateListener } from "expo-network";
import { AppState } from "react-native";

export const listen: QueryListeners = {
	online: (set) => {
		const subscription = addNetworkStateListener((state) => {
			set(state.isConnected !== false && state.isInternetReachable !== false);
		});
		return () => subscription.remove();
	},
	focus: (set) => {
		const subscription = AppState.addEventListener("change", (status) => {
			set(status === "active");
		});
		return () => subscription.remove();
	},
};
