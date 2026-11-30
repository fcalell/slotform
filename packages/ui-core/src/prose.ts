import type { Token, Tokens } from "marked";

export { decodeHTML } from "entities/decode";

export function safeHref(href: string): string | undefined {
	const scheme = href.replaceAll(/[\p{Cc}\s]/gu, "").toLowerCase();
	return /^(?:javascript|vbscript|data):/.test(scheme) ? undefined : href;
}

export function isTop(heading: Tokens.Heading | undefined): boolean {
	return (heading?.depth ?? 1) <= 2;
}

export function keyed<T extends { raw?: string }>(
	tokens: readonly T[],
	parent: string,
): Array<[T, string]> {
	const seen = new Map<string, number>();
	return tokens.map((token) => {
		const base = `${parent}/${token.raw ?? ""}`;
		const count = seen.get(base) ?? 0;
		seen.set(base, count + 1);
		return [token, count === 0 ? base : `${base}#${count}`];
	});
}

export interface Part {
	heading?: Tokens.Heading;
	key: string;
	blocks: Token[];
	parts: Part[];
}

export function parts(tokens: readonly Token[]): Part {
	const root: Part = { key: "root", blocks: [], parts: [] };
	let top: Part | undefined;
	let deep: Part | undefined;
	for (const [token, key] of keyed(tokens, "b")) {
		if (token.type === "space") continue;
		if (token.type === "heading") {
			const heading = token as Tokens.Heading;
			const part: Part = { heading, key, blocks: [], parts: [] };
			if (isTop(heading)) {
				root.parts.push(part);
				top = part;
				deep = undefined;
				continue;
			}
			const holder = top ?? root;
			holder.parts.push(part);
			holder.blocks.push({ type: "part", raw: key } as Tokens.Generic);
			deep = part;
			continue;
		}
		(deep ?? top ?? root).blocks.push(token);
	}
	return root;
}
