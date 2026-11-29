import type { RouterClient } from "@slotform/api/client";

export {
	type ExtraControls,
	FIXTURE_PREFIX,
	fixtureControls,
	type ServeWorker,
} from "./controls.ts";

export interface ServeSeedContext<TRouter> {
	client: RouterClient<TRouter>;
	url: string;
	dir: string;
	fx(path: string): Promise<string>;
}

export type ServeSeed<TRouter> = (
	context: ServeSeedContext<TRouter>,
) => void | Promise<void>;

export function defineServeSeed<TRouter = unknown>(
	seed: ServeSeed<TRouter>,
): ServeSeed<TRouter> {
	return seed;
}
