import { searchRevision } from "__DOCS__/data/catalog.ts";
import searchIndex from "__DOCS__/data/search.json?url&no-inline";
import { useStaticSearch } from "fumadocs-core/search/client/orama-static";

const index = new URL(searchIndex, import.meta.url);
if (import.meta.env.DEV) index.searchParams.set("revision", searchRevision);

export function Search() {
	const { search, onSearchChange, data, error, isLoading } = useStaticSearch({
		from: index.href,
	});
	const results =
		data?.items.flatMap((item) =>
			item.type === "table" ? item.rows : [item],
		) ?? [];
	const links = results.map((item) => (
		<li key={item.id}>
			<a href={item.url}>{item.content}</a>
		</li>
	));
	const empty = search && !isLoading && !error && !links.length;
	return (
		<search>
			<label>
				Search documentation{" "}
				<input
					type="search"
					value={search}
					onChange={(event) => onSearchChange(event.target.value)}
				/>
			</label>
			{error && <p role="alert">{error.message}</p>}
			{empty && <p role="status">No results</p>}
			<ul aria-busy={isLoading}>{links}</ul>
		</search>
	);
}
