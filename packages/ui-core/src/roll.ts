export type Roll = "rise" | "fall";

export function rollOf(from: number, to: number): Roll | undefined {
	if (Number.isNaN(from) || Number.isNaN(to) || from === to) return undefined;
	return to > from ? "rise" : "fall";
}

export function rollShift(roll: Roll | undefined): -1 | 0 | 1 {
	if (roll === undefined) return 0;
	return roll === "rise" ? 1 : -1;
}
