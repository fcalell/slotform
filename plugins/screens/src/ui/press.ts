import type { ControlPoint } from "./aim.ts";

const TRIES: readonly { wait: number; align: ScrollLogicalPosition }[] = [
	{ wait: 0, align: "center" },
	{ wait: 50, align: "start" },
	{ wait: 100, align: "end" },
];

interface PressSteps {
	aim(align: ScrollLogicalPosition): Promise<ControlPoint | null>;
	click(x: number, y: number): Promise<void>;
	landed(): Promise<string | null>;
}

export async function press(
	steps: PressSteps,
	text: string,
): Promise<string | undefined> {
	let miss = "";
	for (const { wait, align } of TRIES) {
		await new Promise((resolve) => setTimeout(resolve, wait));
		const point = await steps.aim(align);
		if (!point) {
			miss = `no control named "${text}"`;
			continue;
		}
		let cover = point.cover;
		if (cover === null) {
			await steps.click(point.x, point.y);
			cover = await steps.landed();
			if (cover === null) return undefined;
		}
		miss = `"${point.label}" is covered by ${cover} at ${Math.round(point.x)},${Math.round(point.y)}`;
	}
	return `${miss} (${TRIES.length} tries)`;
}
