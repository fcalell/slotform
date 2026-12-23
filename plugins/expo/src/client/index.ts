import {
	CLIENT_BUILD_HEADER,
	CLIENT_PLATFORM_HEADER,
} from "@slotform/api/wire";
import { DestinationContext } from "@slotform/ui-core/react/task";
import { createStore, type Store } from "@slotform/ui-core/store";
import * as Application from "expo-application";
import { createElement, type ReactNode, useSyncExternalStore } from "react";
import { Platform } from "react-native";

function versionHeaders(): Record<string, string> {
	const build = Application.nativeBuildVersion;
	const platform =
		Platform.OS === "ios" || Platform.OS === "android" ? Platform.OS : null;
	if (!build || !platform) return {};
	return {
		[CLIENT_BUILD_HEADER]: build,
		[CLIENT_PLATFORM_HEADER]: platform,
	};
}

/** What a destination's `fetch` throws for a request the app made against a server it has since left: it was not sent, or its answer arrived after the switch and was dropped. */
export class DestinationLeft extends Error {
	readonly origin: string;
	constructor(origin: string) {
		super(`The app no longer talks to ${origin}.`);
		this.name = "DestinationLeft";
		this.origin = origin;
	}
}

/** One server the phone talks to. Everything the client keeps per server derives from it, so a switch leaves nothing behind: its `fetch` for transport, its `key` for stored credentials and caches, and its update state. */
export interface Destination {
	/** The server's origin, `https://host[:port]`. */
	readonly origin: string;
	/** The whole origin, its scheme and port included, as a storage-safe name (letters, digits, `.`, `-`, `_`) no other origin has: prefix a secure-store key or a persisted cache with it. */
	readonly key: string;
	/** Sends to this server with the native build headers. It refuses to send once the app has left this server, and rejects an answer that lands after it left, both with `DestinationLeft`, so an old confirmation never reaches the new server's screens. A `426` marks this server's update as required. */
	readonly fetch: typeof globalThis.fetch;
	/** Whether this server answered `426`: it requires a newer build. Kept for this server until the app leaves it, whatever is mounted. */
	readonly updateRequired: Store<boolean>;
	/** Aborted when the app leaves this server. */
	readonly signal: AbortSignal;
}

/** The server the phone talks to now, and the switch to another. */
export interface Destinations {
	current(): Destination;
	/** Leaves the current server and makes `origin` current. Switching to the current origin keeps it. */
	switchTo(origin: string): Destination;
	subscribe(listener: () => void): () => void;
}

function originOf(url: string): string {
	const parsed = new URL(url);
	const local = process.env.NODE_ENV !== "production";
	if (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:")) {
		throw new Error(
			`A server is reached over https (or http in development), not ${url}.`,
		);
	}
	return parsed.origin;
}

function keyOf(origin: string): string {
	return origin.replace(
		/[^A-Za-z0-9.-]/g,
		(character) => `_${character.charCodeAt(0).toString(16).padStart(4, "0")}`,
	);
}

function linked(
	left: AbortSignal,
	caller: AbortSignal | null | undefined,
): AbortSignal {
	if (!caller) return left;
	const both = new AbortController();
	const abort = () => both.abort();
	if (left.aborted || caller.aborted) abort();
	left.addEventListener("abort", abort, { once: true });
	caller.addEventListener("abort", abort, { once: true });
	return both.signal;
}

function destination(origin: string, left: AbortController): Destination {
	const updateRequired = createStore(false);
	const gone = () => left.signal.aborted;
	return {
		origin,
		key: keyOf(origin),
		updateRequired,
		signal: left.signal,
		fetch: async (input, init) => {
			if (gone()) throw new DestinationLeft(origin);
			const request = new Request(input, init);
			if (new URL(request.url).origin !== origin) {
				throw new Error(
					`A request to ${request.url} went through the fetch of ${origin}.`,
				);
			}
			const headers = new Headers(request.headers);
			for (const [name, value] of Object.entries(versionHeaders())) {
				headers.set(name, value);
			}
			const signal = linked(left.signal, init?.signal);
			let response: Response;
			try {
				response = await globalThis.fetch(
					new Request(request, { headers, signal }),
				);
			} catch (error) {
				if (gone()) throw new DestinationLeft(origin);
				throw error;
			}
			if (gone()) throw new DestinationLeft(origin);
			if (response.status === 426) updateRequired.set(true);
			return response;
		},
	};
}

/** The servers the phone talks to, starting at `origin`: build each server's clients from `current()` and rebuild them on a switch. */
export function createDestinations(origin: string): Destinations {
	let left = new AbortController();
	const store = createStore(destination(originOf(origin), left));
	return {
		current: store.get,
		switchTo(next) {
			const target = originOf(next);
			if (target === store.get().origin) return store.get();
			left.abort();
			left = new AbortController();
			store.set(destination(target, left));
			return store.get();
		},
		subscribe: store.subscribe,
	};
}

/** The current destination, re-rendering on a switch. */
export function useDestination(destinations: Destinations): Destination {
	return useSyncExternalStore(destinations.subscribe, destinations.current);
}

/** Whether `destination` requires a newer build. */
export function useUpdateRequired(destination: Destination): boolean {
	return useSyncExternalStore(
		destination.updateRequired.subscribe,
		destination.updateRequired.get,
	);
}

/** Remounts everything under it when the app switches servers, so each server's providers, caches and screens start fresh. The generated entry mounts it outermost. */
export function DestinationRoot(props: {
	destinations: Destinations;
	children: ReactNode;
}): ReactNode {
	const current = useDestination(props.destinations);
	return createElement(
		DestinationContext,
		{
			key: current.key,
			value: { installation: current.key, origin: current.origin },
		},
		props.children,
	);
}
