import type { useRouterContext } from "@slotform/query/tanstack-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";

export const Route = createRootRouteWithContext<
	ReturnType<typeof useRouterContext>
>()({
	component: Outlet,
});
