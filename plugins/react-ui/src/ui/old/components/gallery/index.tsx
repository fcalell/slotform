import { cn } from "@slotform/ui-core/cn";
import type { Datum } from "@slotform/ui-core/read";
import { GALLERY, GALLERY_TILE } from "@slotform/ui-core/roster/gallery";
import { imageAspect } from "@slotform/ui-core/roster/image";
import { text } from "@slotform/ui-core/roster/shared";
import { useState } from "react";
import type { Closed } from "../../../lib/closed.ts";
import { PictureTile, PictureView } from "../image/base.tsx";

const CAPTION = "w-0 min-w-full truncate";

/** One picture of a gallery. */
export interface GalleryItem {
	/** What tells the picture apart from the others, kept while the list changes. */
	key: string;
	/** The picture's address. A selection paints the tile, inert, until its read lands. */
	src: Datum<string>;
	/** What the picture shows: the tile's accessible name and the full view's name (a sentence). */
	alt: string;
	/** The picture's width over its height (`16 / 10`): the tile stands at it, held no narrower than three to four. */
	aspect: number;
	/** A line under the tile, cut to its width (a file's name, a page's address). */
	caption?: string;
}

export interface GalleryProps extends Closed {
	/** The pictures, in the order the full view steps through them. */
	items: readonly GalleryItem[];
}

/** Pictures side by side: each a tile a fixed height at its aspect (no narrower than three to four, cropped from its top; no wider than the container), its caption cut under it, the tiles wrapping a gap apart. */
export function Gallery({ items }: GalleryProps) {
	const [open, setOpen] = useState<string>();
	const at = items.findIndex((item) => item.key === open);
	const shown = items[at];
	const previous = items[at - 1];
	const next = items[at + 1];
	return (
		<div data-wide="" className={GALLERY}>
			{items.map((item) => {
				const ratio = imageAspect("tile", item.aspect);
				return (
					<div key={item.key} className={GALLERY_TILE}>
						<PictureTile
							src={item.src}
							alt={item.alt}
							fit="tile"
							box={{ aspectRatio: ratio }}
							onOpen={() => setOpen(item.key)}
						/>
						{item.caption ? (
							<span className={cn(text({ role: "meta" }), CAPTION)}>
								{item.caption}
							</span>
						) : null}
					</div>
				);
			})}
			<PictureView
				open={shown !== undefined}
				onClose={() => setOpen(undefined)}
				src={shown?.src ?? ""}
				alt={shown?.alt ?? ""}
				steps={
					shown === undefined
						? undefined
						: {
								onPrevious: previous && (() => setOpen(previous.key)),
								onNext: next && (() => setOpen(next.key)),
							}
				}
			/>
		</div>
	);
}
