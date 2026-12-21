import {
	createContext,
	createElement,
	type ReactNode,
	use,
	useState,
} from "react";
import type { ScopeIds } from "../scope.ts";

const ScopeContext = createContext<ScopeIds>(Object.freeze({}));

function sameIds(a: ScopeIds, b: ScopeIds): boolean {
	const keys = Object.keys(a);
	return (
		keys.length === Object.keys(b).length &&
		keys.every((key) => a[key] === b[key])
	);
}

/** Supplies its ids, joined to the outer boundary's, to the tree under it, where `useScopeIds` reads them: sibling boundaries never share a scope. */
export function ScopeBoundary(props: { ids: ScopeIds; children?: ReactNode }) {
	const outer = use(ScopeContext);
	const merged = { ...outer, ...props.ids };
	const [ids, setIds] = useState<ScopeIds>(() => Object.freeze(merged));
	if (!sameIds(ids, merged)) setIds(Object.freeze(merged));
	return createElement(ScopeContext, { value: ids }, props.children);
}

/** The ids of the nearest `ScopeBoundary` joined to every boundary around it; none outside a boundary. */
export function useScopeIds(): ScopeIds {
	return use(ScopeContext);
}
