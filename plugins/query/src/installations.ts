import type { OperationDescriptor } from "@slotform/api/operation";
import type { Destination } from "@slotform/ui-core/react/task";
import type { Query, QueryClient } from "@tanstack/react-query";
import { type Callers, createCallers } from "./caller.ts";
import {
	type Commands,
	createCommands,
	type SubmissionStatus,
} from "./send.ts";

/** Who a client acts as on one installation, and the writes it sends there. */
export interface Installation {
	readonly callers: Callers;
	readonly commands: Commands;
}

/** The installations a client speaks to: the page's own, undefined, and each other an `api` names. */
export interface Installations {
	of(name: string | undefined): Installation;
	/** Follows every installation, one a query first names later included, until the returned call. */
	watch(): () => void;
}

/** Keeps each installation's caller and writes apart: what ends, waits or fails on one leaves the others as they are. */
export function createInstallations(
	client: QueryClient,
	to: Destination,
	schema: Readonly<Record<string, OperationDescriptor>>,
	status: () => SubmissionStatus | undefined,
): Installations {
	const queries = client.getQueryCache();
	const made = new Map<string | undefined, Installation>();
	const stops = new Set<() => void>();
	let watching = false;

	const follow = ({ callers, commands }: Installation) => {
		stops.add(callers.watch());
		stops.add(commands.watch());
	};
	const of = (name: string | undefined): Installation => {
		const known = made.get(name);
		if (known) return known;
		const callers = createCallers(
			client,
			name === undefined ? to : { ...to, installation: name },
			name,
		);
		const one: Installation = {
			callers,
			commands: createCommands(client, callers, schema, status, name),
		};
		made.set(name, one);
		if (watching) follow(one);
		return one;
	};
	const named = (query: Query) =>
		of(query.meta?.installation as string | undefined);
	of(undefined);

	return {
		of,
		watch() {
			for (const query of queries.getAll()) named(query);
			for (const one of made.values()) follow(one);
			watching = true;
			stops.add(
				queries.subscribe((event) => {
					if (event.type === "added") named(event.query);
				}),
			);
			return () => {
				watching = false;
				for (const stop of stops) stop();
				stops.clear();
			};
		},
	};
}
