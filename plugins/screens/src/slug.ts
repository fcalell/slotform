export const slug = (text: string): string =>
	text
		.toLowerCase()
		.split(/[^a-z0-9]+/)
		.filter(Boolean)
		.join("-");

export const openedPart = (opened?: string): string =>
	opened ? `-open-${slug(opened)}` : "";
