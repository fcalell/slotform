import {
	type ComponentType,
	createContext,
	type ReactNode,
	use,
	useEffect,
	useRef,
	useState,
} from "react";
import type { z } from "zod";
import { useNavigation } from "./navigation.tsx";

const MAX_LENGTH = 8192;
const MAX_DEPTH = 64;
type Segment = z.ZodType<string, string>;
type Fields = Readonly<Record<string, Segment>>;
type Steps = Readonly<Record<string, Fields>>;
type Step<S extends Steps, K extends keyof S & string = keyof S & string> = {
	[Kind in K]: { readonly kind: Kind } & {
		readonly [Field in keyof S[Kind]]: z.output<S[Kind][Field]>;
	};
}[K];
type Place<P extends string, F extends Fields> =
	P | `${keyof F & string}/${string}`;
type Address<P extends string, F extends Fields, S extends Steps> = {
	readonly place: Place<P, F>;
	readonly trail: readonly Step<S>[];
};

interface Definition<P extends string, F extends Fields, S extends Steps> {
	/** Static place names. An index sharing a family name has no steps of its own. */
	places: readonly P[];
	/** A schema for the single ID after each family name. */
	families: F;
	/** Named segment validators in serialization order, grouped by step kind. */
	steps: S;
	/** Accept a step after this exact owner prefix in both directions. */
	allows: (owner: Address<P, F, S>, step: Step<S>) => boolean;
	/** Return the semantic parent of a place, if it has one. */
	parent?: (place: Place<P, F>) => Place<P, F> | undefined;
}

type View<Props> = ComponentType<Props> & { preload?(): void };
/** Supply typed renderers for a registered trail and its page boundary. */
export interface TrailPages<
	P extends string,
	F extends Fields,
	S extends Steps,
> {
	/** Views for the registered static places. */
	places: Record<P, View<object>>;
	/** Views for the registered families. */
	families: { [K in keyof F]: View<{ id: z.output<F[K]> }> };
	/** Views receive the arguments of their registered step. */
	steps: { [K in keyof S & string]: View<Step<S, K>> };
	/** Wrap an individual step with app-specific loading, error and retry UI. */
	Boundary: ComponentType<{ step: Step<S>; children: ReactNode }>;
}

/** Mount a validated address beneath the wildcard route that owns it. */
export interface ScopeProps<A> {
	/** The validated address inside the matched wildcard. */
	address: A;
	/** Encoded route prefix before the wildcard, defaulting to the site root. */
	base?: string;
	/** Content rooted at this place. */
	children: ReactNode;
}

function visible(node: Element | null): node is HTMLElement {
	return (
		node instanceof HTMLElement &&
		node.checkVisibility({ visibilityProperty: true }) &&
		!node.closest('[inert], [hidden], :disabled, [aria-disabled="true"]')
	);
}

/** Mount an active view on first display and restore lost focus when uncovered. */
export function Retained({
	shown,
	restoreFocus = true,
	children,
}: {
	/** Show this host or retain its previously displayed content while covered. */
	shown: boolean;
	/** Restore lost focus when this host becomes the active view. */
	restoreFocus?: boolean;
	/** Content keyed by its owner, independent of available width. */
	children: ReactNode;
}) {
	const [seen, setSeen] = useState(shown);
	if (shown && !seen) setSeen(true);
	const box = useRef<HTMLDivElement>(null);
	const last = useRef<HTMLElement>(null);
	useEffect(() => {
		const host = box.current;
		if (!shown || !restoreFocus || !host || host.closest("[inert], [hidden]"))
			return;
		const active = document.activeElement;
		if (
			active &&
			active !== document.body &&
			active.checkVisibility({ visibilityProperty: true })
		)
			return;
		const target = last.current;
		if (visible(target) && host.contains(target))
			target.focus({ preventScroll: true });
		if (host.contains(document.activeElement)) return;
		const region = Array.from(
			host.querySelectorAll<HTMLElement>(
				'section[aria-label], section[aria-labelledby], [role="region"]',
			),
		).find(visible);
		if (region) {
			if (!region.hasAttribute("tabindex")) region.tabIndex = -1;
			region.focus({ preventScroll: true });
		}
	}, [shown, restoreFocus]);
	if (!seen) return null;
	return (
		<div
			hidden={!shown}
			style={{ display: shown ? "contents" : "none" }}
			ref={box}
			onFocusCapture={({ target }) => {
				last.current = target;
			}}
		>
			{children}
		</div>
	);
}

function segment(value: unknown): value is string {
	return (
		typeof value === "string" &&
		value.length > 0 &&
		value !== "." &&
		value !== ".." &&
		value.isWellFormed()
	);
}

function valid(schema: Segment, value: unknown): value is string {
	if (!segment(value)) return false;
	const result = schema.safeParse(value);
	return result.success && result.data === value;
}

function name(value: string) {
	if (!segment(value) || value.includes("/"))
		throw new Error("Invalid trail name.");
}

function encoded(parts: readonly string[]) {
	return parts.map(encodeURIComponent).join("/");
}

/** Define a typed path codec and scoped views for a matched wildcard route. */
export function defineTrail<
	const P extends string,
	const F extends Fields,
	const S extends Steps,
>({ places, families, steps, allows, parent }: Definition<P, F, S>) {
	type At = Address<P, F, S>;
	type Root = At["place"];
	type Item = Step<S>;
	const roots = new Set<string>(places);
	if (roots.size !== places.length) throw new Error("Duplicate trail place.");
	const ids = new Map(Object.entries(families));
	for (const key of [...roots, ...ids.keys()]) name(key);
	const shapes = new Map(
		Object.entries(steps).map(([kind, fields]) => {
			name(kind);
			const entries = Object.entries(fields);
			for (const [field] of entries) {
				if (
					!field ||
					["kind", "key", "ref", "__proto__"].includes(field) ||
					/^\d+$/.test(field)
				)
					throw new Error("Invalid trail argument name.");
			}
			return [kind, entries] as const;
		}),
	);

	function isPlace(value: string): value is Root {
		const at = value.indexOf("/");
		if (at < 0) return roots.has(value);
		const schema = ids.get(value.slice(0, at));
		return !!schema && valid(schema, value.slice(at + 1));
	}

	function parentOf(place: Root) {
		const first = parent?.(place);
		const seen = new Set<Root>([place]);
		for (let next = first; next !== undefined; next = parent?.(next)) {
			if (seen.has(next) || seen.size > MAX_DEPTH || !isPlace(next))
				throw new Error("Invalid trail parent chain.");
			seen.add(next);
		}
		return first;
	}
	for (const place of places) parentOf(place);

	function stepPath(step: Item) {
		const fields = shapes.get(step.kind);
		if (!fields || Object.keys(step).length !== fields.length + 1) return;
		const parts: string[] = [step.kind];
		for (const [key, schema] of fields) {
			const value: unknown = Reflect.get(step, key);
			if (!Object.hasOwn(step, key) || !valid(schema, value)) return;
			parts.push(value);
		}
		return encoded(parts);
	}

	function paths({ place, trail }: At) {
		if (
			!isPlace(place) ||
			trail.length > MAX_DEPTH ||
			(ids.has(place) && trail.length)
		)
			return;
		const at = place.indexOf("/");
		const root = at < 0 ? [place] : [place.slice(0, at), place.slice(at + 1)];
		let path = `/${encoded(root)}`;
		const prefixes = [path];
		for (const [i, step] of trail.entries()) {
			const part = stepPath(step);
			if (!part || !allows({ place, trail: trail.slice(0, i) }, step)) return;
			path += `/${part}`;
			if (path.length > MAX_LENGTH) return;
			prefixes.push(path);
		}
		if (path.length <= MAX_LENGTH) return prefixes;
	}

	function parse(href: string): At | undefined {
		const end = href.search(/[?#]/);
		const path = end < 0 ? href : href.slice(0, end);
		if (
			!path.startsWith("/") ||
			path.length > MAX_LENGTH ||
			path.includes("\\")
		)
			return;
		let parts: string[];
		try {
			parts = path.slice(1).split("/").map(decodeURIComponent);
		} catch {
			return;
		}
		const first = parts[0];
		if (!first || first.includes("/")) return;
		let i = 1;
		const place =
			ids.has(first) && i < parts.length ? `${first}/${parts[i++]}` : first;
		if (!isPlace(place)) return;
		const trail: Item[] = [];
		while (i < parts.length) {
			if (trail.length >= MAX_DEPTH) return;
			const kind = parts[i++];
			const fields = kind && shapes.get(kind);
			if (!fields || i + fields.length > parts.length) return;
			const values = Object.fromEntries(
				fields.map(([field]) => [field, parts[i++]]),
			);
			trail.push({ kind, ...values } as Item);
		}
		const address = { place, trail };
		if (!paths(address)) return;
		parentOf(place);
		return address;
	}

	function href(address: At): string {
		const path = paths(address)?.at(-1);
		if (!path) throw new Error("Invalid trail target.");
		parentOf(address.place);
		return path;
	}

	function sameStep(a: Item | undefined, b: Item | undefined) {
		if (!a || !b || a.kind !== b.kind) return false;
		const path = stepPath(a);
		return path !== undefined && path === stepPath(b);
	}

	type Position = {
		address: At;
		depth: number;
		base: string;
		prefixes: string[];
	};
	const Context = createContext<Position | undefined>(undefined);

	function Scope({ address, base = "/", children }: ScopeProps<At>) {
		const prefixes = paths(address);
		if (
			!prefixes ||
			!base.startsWith("/") ||
			/[?#\\\p{Cc}]/u.test(base) ||
			base.startsWith("//")
		)
			throw new Error("Invalid trail scope.");
		parentOf(address.place);
		const prefix = base.replace(/\/$/, "");
		const identity = JSON.stringify([prefix, prefixes[0]]);
		return (
			<Context
				key={identity}
				value={{ address, depth: 0, base: prefix, prefixes }}
			>
				{children}
			</Context>
		);
	}

	function usePosition() {
		const value = use(Context);
		if (!value) throw new Error("A trail view needs a Scope.");
		return value;
	}

	function useScope() {
		const { address, depth, base, prefixes } = usePosition();
		const navigation = useNavigation();
		const { place, trail } = address;
		const self = prefixes[depth];
		if (!self) throw new Error("Invalid trail depth.");
		const root = depth === 0 ? parentOf(place) : undefined;
		const previous =
			root === undefined
				? prefixes[depth - 1]
				: href({ place: root, trail: [] });
		const parent = previous === undefined ? undefined : base + previous;
		const own = trail.slice(0, depth);
		return {
			address,
			depth,
			parent,
			self: base + self,
			ancestors: prefixes.slice(0, depth).map((path) => base + path),
			child: trail[depth],
			target: (step: Item) => base + href({ place, trail: [...own, step] }),
			close: async () => {
				if (parent !== undefined) await navigation.close(parent);
			},
		};
	}

	function pages(views: TrailPages<P, F, S>) {
		const { Boundary } = views;
		const steps = Object.freeze({ ...views.steps });
		const places = new Map<string, View<object>>(
			Object.entries<View<object>>(views.places),
		);
		const families = Object.freeze({ ...views.families });

		function placeAt(place: Root) {
			const i = place.indexOf("/");
			if (i < 0) {
				const View = places.get(place);
				if (!View) throw new Error("Unregistered trail place.");
				return { View, id: undefined };
			}
			if (!isPlace(place)) throw new Error("Invalid trail place.");
			const View = families[place.slice(0, i)] as View<{ id: string }>;
			return { View, id: place.slice(i + 1) };
		}

		function preload(path: string) {
			const address = parse(path);
			if (!address) return;
			placeAt(address.place).View.preload?.();
			for (const step of address.trail) steps[step.kind].preload?.();
		}

		function Place({ place }: { place?: Root }) {
			const { address } = usePosition();
			const { View, id } = placeAt(place ?? address.place);
			if (id === undefined) return <View />;
			return <View id={id} />;
		}

		function Page({ step }: { step: Item }) {
			const View = steps[step.kind] as View<Item>;
			const key = stepPath(step);
			if (!key) throw new Error("Invalid trail step.");
			return (
				<Boundary key={key} step={step}>
					<View {...step} />
				</Boundary>
			);
		}

		function useTrail(children: ReactNode) {
			const position = usePosition();
			const { address, prefixes, base } = position;
			return prefixes.map((path, depth) => {
				const step = address.trail[depth - 1];
				const content = step ? (
					<Context value={{ ...position, depth }}>
						<Page step={step} />
					</Context>
				) : (
					children
				);
				return { href: base + path, step, content };
			});
		}

		function Trail() {
			const levels = useTrail(null);
			return levels.map(
				({ href, content, step }, index) =>
					step && (
						<Retained key={href} shown={index === levels.length - 1}>
							{content}
						</Retained>
					),
			);
		}
		return { Place, Page, Trail, useTrail, preload };
	}

	return { parse, href, sameStep, Scope, useScope, pages };
}
