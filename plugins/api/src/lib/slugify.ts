import slugifyPkg from "slugify";

export const RESERVED_SLUGS = [
	"admin",
	"api",
	"system",
	"auth",
	"new",
	"settings",
] as const;

const reserved = new Set<string>(RESERVED_SLUGS);

export function slugify(text: string): string {
	return slugifyPkg(text.replaceAll(".", " "), {
		lower: true,
		strict: true,
		trim: true,
	});
}

export function isReservedSlug(slug: string): boolean {
	return reserved.has(slug);
}
