import {
	type AnyRouteMatch,
	type HistoryLocation,
	type RegisteredRouter,
	type RouterHistory,
	type ToOptions,
	useRouter,
	useRouterState,
} from "@tanstack/react-router";
import {
	createContext,
	type ReactNode,
	use,
	useLayoutEffect,
	useState,
	useSyncExternalStore,
} from "react";
import { z } from "zod";

type Path = Extract<keyof RegisteredRouter["routesByPath"], string>;
type Target =
	| string
	| {
			[To in Path]: { to: To } & Pick<
				ToOptions<RegisteredRouter, string, To & string>,
				"params" | "search" | "hash"
			>;
	  }[Path];

/** Describe the effect of an unmodified same-tab link activation. */
export interface NavigationIntent {
	/** Push a visit, replace the current view, or return to a known parent. */
	history?: "visit" | "replace" | "return";
	/** Pass a focus request only on a successful same-tab activation. */
	foreground?: string;
}

interface Guard {
	/** Protect this owner while it has unfinished work. */
	when: boolean;
	/** Match departures that would remove this owner; omitted means every change. */
	leaves?: (href: string, matches: readonly AnyRouteMatch[]) => boolean;
	/** Allow the change by returning true, after saving if needed. */
	confirm: () => boolean | Promise<boolean>;
	/** Release abandoned work only after the history transition succeeds. */
	discard?: () => void;
	/** Ask descendants before ancestors; equal depths follow registration order. */
	depth?: number;
}

interface NavigationProps {
	/** Replace the navigation session when the identity allowed to see the work changes. */
	authority?: string;
	/** Return a place key for addresses safe to remember during this session. */
	resume?: (href: string) => string | undefined;
	/** Mount once inside the router around the participating routes. */
	children: ReactNode;
}

const internal = z
	.string()
	.regex(/^\/(?![\\/])/)
	.refine((href) => !/[\p{Cc}\\]/u.test(href));

function address(router: RegisteredRouter, target: Target) {
	return internal.parse(
		typeof target === "string"
			? target
			: router.buildLocation(target).publicHref,
	);
}

function activation(location: HistoryLocation, foreground?: string) {
	return { href: location.href, key: location.state.__TSR_key, foreground };
}

function createSession(router: RegisteredRouter) {
	const history: RouterHistory = router.history;
	const guards = new Set<{ value: Guard }>();
	const remembered = new Map<string, string>();
	let visit = activation(history.location);
	let reveal = visit;
	const listeners = new Set<() => void>();
	let operationOwner: { visit: typeof visit } | undefined;
	function publish(owner: typeof operationOwner) {
		operationOwner = owner;
		for (const notify of listeners) notify();
	}
	let previous: string | undefined;
	let deciding = false;
	let mounted = true;
	let request:
		| {
				href: string;
				foreground?: string;
				finish: () => void;
				traverse: boolean;
		  }
		| undefined;
	let accepted:
		| { key: string | undefined; discard: (() => void)[] }
		| undefined;

	function listen() {
		mounted = true;
		const unblock = history.block({
			enableBeforeUnload: () =>
				Array.from(guards).some((owner) => owner.value.when),
			blockerFn: async ({ nextLocation }) => {
				const pending =
					request?.href === nextLocation.href ? request : undefined;
				const block = () => {
					pending?.finish();
					return true;
				};
				if (deciding || !mounted) return block();
				deciding = true;
				const start = visit;
				try {
					const active = Array.from(guards, (owner) => owner.value)
						.filter((guard) => guard.when)
						.sort((a, b) => (b.depth ?? 0) - (a.depth ?? 0));
					const discard: (() => void)[] = [];
					if (active.length) {
						const location = router.parseLocation(nextLocation);
						const matches = router.matchRoutes(
							location.pathname,
							location.search,
						);
						for (const guard of active) {
							if (guard.leaves && !guard.leaves(nextLocation.href, matches))
								continue;
							if (!(await guard.confirm()) || start !== visit || !mounted)
								return block();
							if (guard.discard) discard.push(guard.discard);
						}
					}
					accepted = { key: nextLocation.state.__TSR_key, discard };
					return false;
				} catch (error) {
					console.error(error);
					return block();
				} finally {
					deciding = false;
				}
			},
		});
		const unsubscribe = history.subscribe(({ location, action }) => {
			const key = location.state.__TSR_key;
			if (key === visit.key && location.href === visit.href) return;
			if (action.type === "PUSH") previous = visit.href;
			else if (action.type !== "REPLACE") previous = undefined;
			const pending = request;
			request = undefined;
			visit = activation(
				location,
				pending?.href === location.href ? pending.foreground : undefined,
			);
			reveal = visit;
			if (pending?.traverse) pending.finish();
			const completed = accepted;
			accepted = undefined;
			if (completed && completed.key === key)
				for (const discard of completed.discard) discard();
		});
		return () => {
			mounted = false;
			request?.finish();
			unsubscribe();
			unblock();
		};
	}

	async function transition(href: string, intent: NavigationIntent = {}) {
		if (deciding || request) return;
		if (href === visit.href) {
			if (intent.foreground !== undefined) {
				reveal = activation(history.location, intent.foreground);
				for (const notify of listeners) notify();
			}
			return;
		}
		const stopped = Promise.withResolvers<void>();
		const pending = {
			href,
			foreground: intent.foreground,
			finish: () => stopped.resolve(),
			traverse:
				intent.history === "return" && previous === href && history.canGoBack(),
		};
		request = pending;
		try {
			if (pending.traverse) {
				history.back();
				await stopped.promise;
				return;
			}
			await Promise.race([
				router.navigate({
					href,
					replace: intent.history === "replace" || intent.history === "return",
				}),
				stopped.promise,
			]);
		} finally {
			if (request === pending) request = undefined;
		}
	}

	return {
		guards,
		listen,
		remembered,
		subscribe(notify: () => void) {
			listeners.add(notify);
			return () => {
				listeners.delete(notify);
			};
		},
		leaving: () => operationOwner?.visit === visit,
		reveal: () => reveal,
		at(href: string) {
			const start = visit;
			const current = () => mounted && visit === start && start.href === href;
			const follow = (href: string, intent?: NavigationIntent) =>
				current() ? transition(href, intent) : Promise.resolve();
			return {
				href,
				visit: start,
				current,
				resume: (place: string) => remembered.get(place),
				link(target: Target, intent?: NavigationIntent) {
					const href = address(router, target);
					return {
						href,
						onFollow: () => {
							if (mounted) void transition(href, intent);
						},
					};
				},
				open: (target: Target) => follow(address(router, target)),
				replace: (target: Target) =>
					follow(address(router, target), { history: "replace" }),
				close: (target: Target) =>
					follow(address(router, target), { history: "return" }),
				async leave<T>(operation: () => Promise<T>, go: (result: T) => void) {
					if (!current())
						throw new Error("Cannot start work from a previous visit.");
					const owner = { visit: start };
					publish(owner);
					try {
						const result = await operation();
						if (current() && operationOwner === owner) go(result);
						return result;
					} finally {
						if (operationOwner === owner) publish(undefined);
					}
				},
			};
		},
	};
}

type Session = ReturnType<typeof createSession>;
const Context = createContext<
	| {
			session: Session;
			navigation: ReturnType<Session["at"]> & {
				leaving: boolean;
				foreground: string | undefined;
			};
	  }
	| undefined
>(undefined);

function Mounted({ resume, children }: NavigationProps) {
	const router = useRouter();
	const [session] = useState(() => createSession(router));
	const location = useRouterState({
		select: (state) => state.resolvedLocation ?? state.location,
	});
	const leaving = useSyncExternalStore(
		session.subscribe,
		session.leaving,
		() => false,
	);
	const reveal = useSyncExternalStore(
		session.subscribe,
		session.reveal,
		session.reveal,
	);
	useLayoutEffect(session.listen, [session]);
	useLayoutEffect(() => {
		if (!resume) return;
		const remember = () => {
			const resolved = router.state.resolvedLocation;
			if (
				!resolved ||
				router.state.matches.some((match) => match.status !== "success")
			)
				return;
			const place = resume(resolved.publicHref);
			if (place !== undefined)
				session.remembered.set(place, resolved.publicHref);
		};
		remember();
		return router.subscribe("onResolved", remember);
	}, [router, session, resume]);
	const navigation = {
		...session.at(location.publicHref),
		foreground:
			reveal.href === location.publicHref ? reveal.foreground : undefined,
		leaving,
	};
	return <Context value={{ session, navigation }}>{children}</Context>;
}

/** Mount navigation for this router and authority around the app's workspace. */
export function Navigation(props: NavigationProps) {
	return <Mounted key={props.authority} {...props} />;
}

function useSession() {
	const context = use(Context);
	if (!context) throw new Error("Navigation is missing above this destination");
	return context;
}

/** Build typed links and perform guarded visits from the current activation. */
export function useNavigation() {
	return useSession().navigation;
}

/** Protect a scope or view against navigation and document unload while work is pending. */
export function useNavigationGuard(guard: Guard) {
	const { session } = useSession();
	const [owner] = useState(() => ({ value: guard }));
	useLayoutEffect(() => {
		owner.value = guard;
	}, [owner, guard]);
	useLayoutEffect(() => {
		session.guards.add(owner);
		return () => {
			session.guards.delete(owner);
		};
	}, [session, owner]);
}
