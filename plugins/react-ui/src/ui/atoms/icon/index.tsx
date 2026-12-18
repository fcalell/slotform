import { cn } from "@slotform/ui-core/cn";
import type { IconName } from "@slotform/ui-core/descriptors";
import { type IconFit, icon } from "@slotform/ui-core/roster/icon";
import { ICON_STROKE, type IconStroke } from "@slotform/ui-core/tokens";
import { Icon as Glyph, type LucideIconData } from "lucide-react";
import files from "lucide-react/dynamicIconImports";
import { useEffect, useReducer } from "react";
import type { Closed } from "../../lib/closed.ts";
import { PAINT_BOX } from "../../lib/paint.tsx";

const GLYPH = "shrink-0";

type File = keyof typeof files;

const pascal = (file: string) =>
	file.replace(/(?:^|-)(\w)/g, (_, first: string) => first.toUpperCase());

const FILES = new Map(
	(Object.keys(files) as File[]).map((file) => [pascal(file), file]),
);

const drawn = new Map<IconName, LucideIconData>();
const loading = new Map<IconName, Promise<void>>();

function load(name: IconName): Promise<void> {
	const file = FILES.get(name);
	if (!file) return Promise.reject(new Error(`no Lucide glyph ${name}`));
	let pending = loading.get(name);
	if (!pending) {
		pending = files[file]().then((module) => {
			drawn.set(name, (module as { __iconData: LucideIconData }).__iconData);
		});
		loading.set(name, pending);
	}
	return pending;
}

function useGlyph(name: IconName): LucideIconData | undefined {
	const [, loaded] = useReducer((count: number) => count + 1, 0);
	const data = drawn.get(name);
	useEffect(() => {
		if (drawn.has(name)) return;
		let live = true;
		load(name).then(() => {
			if (live) loaded();
		});
		return () => {
			live = false;
		};
	}, [name]);
	return data;
}

interface IconProps extends Closed {
	name: IconName;
	fit?: IconFit;
}

/** What every icon draws: the public `Icon` at the line weight, or a mark that carries meaning (a change mark) at the mark weight. */
export function IconBase({
	name,
	fit,
	stroke,
	painted,
}: IconProps & { stroke: IconStroke; painted?: boolean }) {
	const data = useGlyph(name);
	if (painted || !data)
		return (
			<span
				aria-hidden
				className={cn(icon({ fit: fit ?? "body" }), GLYPH, PAINT_BOX)}
			/>
		);
	return (
		<Glyph
			icon={data}
			className={cn(icon({ fit: fit ?? "body" }), GLYPH)}
			strokeWidth={ICON_STROKE[stroke]}
			aria-hidden
		/>
	);
}

/** A glyph in the ink of its place (currentColor), at the size of what it sits beside. */
export function Icon({ name, fit }: IconProps) {
	return <IconBase name={name} fit={fit} stroke="line" />;
}
