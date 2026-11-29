const COUNTS = [
	42, 31, 58, 24, 66, 19, 73, 38, 81, 27, 64, 33, 55, 22, 47, 29, 61, 36, 52,
	18, 44, 26, 39, 15,
];

export const WEEKS = COUNTS.map((count, index) => ({
	week: `W${index + 1}`,
	count,
}));

export const HOURS = [
	["00h", 12],
	["04h", 6],
	["08h", 28],
	["12h", 51],
	["16h", 64],
	["20h", 47],
].map(([hour, count]) => ({ hour: String(hour), count: Number(count) }));
