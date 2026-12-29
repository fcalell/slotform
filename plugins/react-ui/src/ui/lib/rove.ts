import { createRovingFocus, definePrimitive } from "@ui-sdk/core";
import { createParts } from "@ui-sdk/react/primitive";

interface Item {
	value: string;
	preferred?: boolean;
}

const roving = definePrimitive({
	name: "rove",
	options: { vertical: "boolean" },
	state: (_: { vertical?: boolean }): { stop: string | null } => ({
		stop: null,
	}),
	api: (context) =>
		createRovingFocus(context, {
			slot: "item",
			key: "stop",
			orientation: () =>
				context.options().vertical ? "vertical" : "horizontal",
			loop: () => context.options().vertical ?? false,
			remember: false,
			preferred: ({ props }: { props: Item }) => props.preferred ?? false,
			claims: (_, { props }) => props.preferred ?? true,
		}),
	slots: (slot) => ({
		item: slot<Item>({
			props: { value: "string", preferred: "boolean" },
			bind: (el, part) => part.api.bind(el, part),
			attrs: (state, item) => ({ tabindex: item.api.tabIndex(state, item) }),
			on: {
				keydown: (event, { el, api }) => {
					if (el) api.keydown(event, el);
				},
			},
		}),
	}),
});

export const Rove = createParts(roving, { item: "button" });
