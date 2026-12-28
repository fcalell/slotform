export const socketKey = (installation: string | undefined, url: string) => [
	"ws",
	installation ?? null,
	url,
];
