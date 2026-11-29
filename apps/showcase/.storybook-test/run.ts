import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
	globalExcludes,
	parseShots,
	parseWidths,
	pick,
	selectionEnv,
	shotsSince,
	stateExcludes,
} from "@slotform/screens/node";
import { STATES } from "@slotform/ui-core/roster";
import { MODE, writeStories } from "../.storybook/generate.ts";

const APP = fileURLToPath(new URL("..", import.meta.url));

const { values } = parseArgs({
	options: {
		component: { type: "string" },
		example: { type: "string" },
		state: { type: "string" },
		mode: { type: "string" },
		width: { type: "string" },
		shots: { type: "string" },
	},
});

const { previewGlobals, components } = await writeStories();
const named = pick(
	"component",
	values.component,
	components.map((c) => c.component),
);
const chosen = components.filter((c) => named.includes(c.component));
const examples = pick("example", values.example, [
	...new Set(chosen.flatMap((c) => [...c.examples.keys()])),
]);
const files = chosen.flatMap((c) =>
	[...c.examples.keys()]
		.filter((example) => examples.includes(example))
		.map((example) => `stories/${c.file}/${example}.stories.ts`),
);
const states = STATES.filter((state) =>
	chosen.some((c) =>
		examples.some((example) =>
			c.examples.get(example)?.some((drawn) => drawn.state === state),
		),
	),
);
const shots = parseShots(values.shots, APP);
const exclude = [
	...globalExcludes(previewGlobals, MODE, values.mode),
	...stateExcludes(values.state, states),
];

const started = Date.now();
for (const width of parseWidths(values.width)) {
	const { status } = spawnSync(
		"vitest",
		[
			"run",
			"--config",
			".storybook-test/vitest.config.ts",
			"--passWithNoTests",
			...files,
		],
		{
			cwd: APP,
			stdio: "inherit",
			env: {
				...process.env,
				...selectionEnv({
					widths: [width],
					exclude,
					shots,
					full: false,
					open: null,
					search: null,
				}),
			},
		},
	);
	if (status !== 0) process.exitCode = status ?? 1;
}
if (shots) console.log(shotsSince(shots, started).join("\n"));
