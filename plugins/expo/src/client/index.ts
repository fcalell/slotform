import { createStore } from "@slotform/ui-core/store";
import * as Application from "expo-application";
import { Platform } from "react-native";
import {
	CLIENT_BUILD_HEADER,
	CLIENT_PLATFORM_HEADER,
} from "../version-gate-shared.ts";

function currentPlatform(): "ios" | "android" | null {
	return Platform.OS === "ios" || Platform.OS === "android"
		? Platform.OS
		: null;
}

function versionHeaders(): Record<string, string> {
	const build = Application.nativeBuildVersion;
	const platform = currentPlatform();
	if (!build || !platform) return {};
	return {
		[CLIENT_BUILD_HEADER]: build,
		[CLIENT_PLATFORM_HEADER]: platform,
	};
}

const updateRequired = createStore(undefined);

export function onUpdateRequired(cb: () => void): () => void {
	return updateRequired.subscribe(cb);
}

export function createVersionGatedFetch(
	base: typeof fetch = fetch,
): typeof fetch {
	return async (input, init) => {
		const headers = new Headers(
			input instanceof Request ? input.headers : undefined,
		);
		if (init?.headers) {
			for (const [key, value] of new Headers(init.headers)) {
				headers.set(key, value);
			}
		}
		for (const [key, value] of Object.entries(versionHeaders())) {
			headers.set(key, value);
		}
		const response = await base(input, { ...init, headers });
		if (response.status === 426) updateRequired.emit();
		return response;
	};
}
