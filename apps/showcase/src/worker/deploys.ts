import {
	chosen,
	eachMember,
	type MemberSource,
} from "@slotform/api/lib/chosen";
import { membership } from "@slotform/api/lib/membership";
import type { MemberReport, Selector } from "@slotform/api/schema";
import { z } from "@slotform/api/schema";
import { type region, status } from "./schemas.ts";

export const deploy = z.object({
	id: z.string(),
	author: z.string(),
	message: z.string(),
	branch: z.string(),
	commit: z.string(),
	age: z.string(),
	state: status,
	environment: z.enum(["production", "preview"]),
	progress: z.number().min(0).max(1).optional(),
});

export const previewQuery = z.object({});

type Deploy = z.infer<typeof deploy>;
type Region = z.infer<typeof region>;
type Stored = Deploy & { region: Region };
type PreviewQuery = z.infer<typeof previewQuery>;

const HOUR = 3_600_000;

const SEED: readonly Omit<Stored, "age">[] = [
	{
		id: "d1",
		author: "Ana Ruiz",
		message: "Cache the build output",
		branch: "main",
		commit: "a41c9e2",
		state: "done",
		environment: "production",
		region: "fra",
	},
	{
		id: "d2",
		author: "Ben Kaya",
		message: "Move image resizing to the edge",
		branch: "preview/img-edge",
		commit: "7d0e2b1",
		state: "done",
		environment: "preview",
		region: "fra",
	},
	{
		id: "d3",
		author: "Ana Ruiz",
		message: "Raise the API timeout",
		branch: "main",
		commit: "c93f0d4",
		state: "done",
		environment: "production",
		region: "iad",
	},
	{
		id: "d4",
		author: "Chen Wu",
		message: "Try the new checkout copy",
		branch: "preview/checkout-copy",
		commit: "18be6a0",
		state: "done",
		environment: "preview",
		region: "iad",
	},
	{
		id: "d5",
		author: "Ben Kaya",
		message: "Split the search index",
		branch: "preview/search-split",
		commit: "5fa2c7e",
		state: "failed",
		environment: "preview",
		region: "sin",
	},
	{
		id: "d6",
		author: "Chen Wu",
		message: "Prefetch the cart",
		branch: "preview/cart-prefetch",
		commit: "e07d91b",
		state: "done",
		environment: "preview",
		region: "fra",
	},
];

const rows = new Map<string, Stored>();
const down = new Set<Region>();
let made = 0;

export function seed(): void {
	const now = Date.now();
	rows.clear();
	for (const [at, each] of SEED.entries()) {
		rows.set(each.id, {
			...each,
			age: new Date(now - (at + 1) * 6 * HOUR).toISOString(),
		});
	}
	down.clear();
	down.add("sin");
	made = SEED.length;
}

seed();

const listed = (each: Stored): Deploy => {
	const { region: _, ...shown } = each;
	return shown;
};

const newest = () =>
	[...rows.values()].sort((a, b) => (a.age < b.age ? 1 : -1));

export function page(cursor: string | undefined, limit: number) {
	const all = newest();
	const from = Number(cursor ?? 0);
	const to = from + limit;
	return {
		data: all.slice(from, to).map(listed),
		nextCursor: to < all.length ? String(to) : null,
	};
}

export function found(id: string): Stored | undefined {
	return rows.get(id);
}

export function start(branch: string): Deploy {
	made += 1;
	const id = `d${made}`;
	const row: Stored = {
		id,
		author: "you",
		message: `Deploy ${branch}`,
		branch,
		commit: id.padEnd(7, "0"),
		age: new Date().toISOString(),
		state: "done",
		environment: branch === "main" ? "production" : "preview",
		region: "fra",
	};
	rows.set(id, row);
	return listed(row);
}

export function remove(id: string): boolean {
	return rows.delete(id);
}

const previewIds = () =>
	[...rows.values()]
		.filter((each) => each.environment === "preview")
		.map((each) => each.id)
		.sort();

export async function previews(): Promise<{
	count: number;
	membership: string;
}> {
	const ids = previewIds();
	return { count: ids.length, membership: await membership(ids) };
}

const source: MemberSource<PreviewQuery> = {
	matching: previewIds,
	reached: (ids) => ids.filter((id) => rows.get(id)?.environment === "preview"),
};

async function contact(edge: Region): Promise<void> {
	await Promise.resolve();
	if (down.delete(edge)) {
		throw new Error(`The ${edge} edge did not answer.`);
	}
}

async function takeDown(id: string): Promise<boolean> {
	const row = rows.get(id);
	if (!row) return false;
	await contact(row.region);
	return rows.delete(id);
}

export async function removePreviews(
	selection: Selector<PreviewQuery>,
): Promise<MemberReport> {
	return eachMember(await chosen(selection, source), takeDown);
}
