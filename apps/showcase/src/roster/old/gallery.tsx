import { Gallery } from "@slotform/react-ui/components/old/gallery";
import type { Examples } from "../example.ts";
import { readIn } from "../reads.ts";

const HOME =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='1000'%3E%3Crect width='1600' height='1000' fill='%232f3a45'/%3E%3Crect x='120' y='120' width='640' height='72' rx='12' fill='%239fb7c9'/%3E%3Crect x='120' y='260' width='1360' height='560' rx='24' fill='%233d4a57'/%3E%3C/svg%3E";
const SEARCH =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1600' height='1000'%3E%3Crect width='1600' height='1000' fill='%232f3a45'/%3E%3Crect x='120' y='120' width='1360' height='96' rx='16' fill='%233d4a57'/%3E%3Crect x='120' y='300' width='900' height='48' rx='10' fill='%239fb7c9'/%3E%3Crect x='120' y='400' width='700' height='48' rx='10' fill='%239fb7c9'/%3E%3C/svg%3E";
const PHONE =
	"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='390' height='844'%3E%3Crect width='390' height='844' fill='%232f3a45'/%3E%3Crect x='32' y='96' width='200' height='40' rx='8' fill='%239fb7c9'/%3E%3Crect x='32' y='180' width='326' height='420' rx='16' fill='%233d4a57'/%3E%3C/svg%3E";

export const examples = {
	previews: {
		rest: () => (
			<Gallery
				items={[
					{
						key: "home",
						src: HOME,
						alt: "The home page of the preview deploy",
						aspect: 16 / 10,
						caption: "docs-site-fix-search.northwind.dev",
					},
					{
						key: "search",
						src: SEARCH,
						alt: "The search page of the preview deploy",
						aspect: 16 / 10,
						caption: "docs-site-fix-search.northwind.dev/search",
					},
					{
						key: "phone",
						src: PHONE,
						alt: "The home page at phone width",
						aspect: 390 / 844,
						caption: "At 390 px",
					},
				]}
			/>
		),
		loading: () => (
			<Gallery
				items={[
					{
						key: "home",
						src: readIn("gallery/home", "loading", HOME, ""),
						alt: "The home page of the preview deploy",
						aspect: 16 / 10,
						caption: "docs-site-fix-search.northwind.dev",
					},
					{
						key: "search",
						src: readIn("gallery/search", "loading", SEARCH, ""),
						alt: "The search page of the preview deploy",
						aspect: 16 / 10,
						caption: "docs-site-fix-search.northwind.dev/search",
					},
				]}
			/>
		),
		error: () => (
			<Gallery
				items={[
					{
						key: "home",
						src: HOME,
						alt: "The home page of the preview deploy",
						aspect: 16 / 10,
						caption: "docs-site-fix-search.northwind.dev",
					},
					{
						key: "search",
						src: "",
						alt: "The search page of the preview deploy",
						aspect: 16 / 10,
						caption: "docs-site-fix-search.northwind.dev/search",
					},
				]}
			/>
		),
	},
} satisfies Examples;
