import {
	createContext,
	createElement,
	type ReactNode,
	use,
	useLayoutEffect,
	useMemo,
	useState,
} from "react";
import { registerScope, releaseScope, type ScopeIds } from "../scope.ts";

const ScopeContext = createContext<{ ids: ScopeIds; depth: number }>({
	ids: {},
	depth: 0,
});

function sameIds(a: ScopeIds, b: ScopeIds): boolean {
	const keys = Object.keys(a);
	return (
		keys.length === Object.keys(b).length &&
		keys.every((key) => a[key] === b[key])
	);
}

export function ScopeBoundary(props: { ids: ScopeIds; children?: ReactNode }) {
	const outer = use(ScopeContext);
	const merged = { ...outer.ids, ...props.ids };
	const [ids, setIds] = useState(merged);
	if (!sameIds(ids, merged)) setIds(merged);
	const depth = outer.depth + 1;
	const [shown, setShown] = useState<ScopeIds>();
	useLayoutEffect(() => {
		registerScope(ids, depth);
		setShown(ids);
		return () => releaseScope(ids, outer.ids, outer.depth);
	}, [ids, depth, outer.ids, outer.depth]);
	const value = useMemo(() => ({ ids, depth }), [ids, depth]);
	return shown === ids
		? createElement(ScopeContext, { value }, props.children)
		: null;
}
