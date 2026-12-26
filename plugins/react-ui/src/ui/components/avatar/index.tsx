import { useState } from "react";

const SIZES = {
	small: "size-6 text-[0.625rem]",
	medium: "size-9 text-small",
	large: "size-14 text-lead",
};

const FILLS = ["bg-pressed text-ink", "bg-ink-3 text-page", "bg-ink text-page"];

const initials = (name: string) =>
	name
		.split(/\s+/)
		.slice(0, 2)
		.map((word) => word[0]?.toUpperCase())
		.join("");

const fillOf = (name: string) =>
	FILLS[[...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 3];

export interface AvatarProps {
	name: string;
	/** An address of the picture. Without one, or when it does not load, the initials stand there. */
	src?: string;
	size?: keyof typeof SIZES;
	/** For a place or a group, in place of a person. */
	square?: boolean;
}

/** A person as a picture or as initials. */
export function Avatar({ name, src, size = "medium", square }: AvatarProps) {
	const [failed, setFailed] = useState<string>();
	const shape = `inline-flex shrink-0 items-center justify-center font-semibold ${square ? "rounded-lg" : "rounded-full"} ${SIZES[size]}`;
	return src && src !== failed ? (
		<img
			src={src}
			alt={name}
			onError={() => setFailed(src)}
			className={`${shape} object-cover`}
		/>
	) : (
		<span role="img" aria-label={name} className={`${shape} ${fillOf(name)}`}>
			{initials(name)}
		</span>
	);
}

/** Several people in little room, and how many more there are. */
export function AvatarStack({
	people,
	most,
}: {
	people: readonly Pick<AvatarProps, "name" | "src">[];
	/** How many are drawn. */
	most: number;
}) {
	const more = people.length - most;
	return (
		<span className="flex -space-x-1.5 *:ring-2 *:ring-page">
			{people.slice(0, most).map((person, index) => (
				<Avatar key={`${index}-${person.name}`} {...person} />
			))}
			{more > 0 && (
				<span className="inline-flex size-9 items-center justify-center rounded-full bg-surface font-semibold text-ink-2 text-small">
					+{more}
				</span>
			)}
		</span>
	);
}
