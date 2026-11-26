/** Pictures a board accepts. SVG is left out on purpose: it can carry scripts. */
const IMAGE_TYPES: Record<string, string> = {
	'image/png': 'png',
	'image/jpeg': 'jpg',
	'image/gif': 'gif',
	'image/webp': 'webp'
};
const IMAGE_NAME = /^[0-9a-f-]{36}\.(png|jpg|gif|webp)$/;

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** A new random file name for a picture of this type, or `null` for a type a board refuses. */
export function newImageName(type: string): string | null {
	const extension = IMAGE_TYPES[type];
	return extension ? `${crypto.randomUUID()}.${extension}` : null;
}

/** Content type of a stored picture name, or `null` when the name is not one the board gave. */
export function imageType(name: string): string | null {
	const match = IMAGE_NAME.exec(name);
	if (!match) return null;
	return Object.keys(IMAGE_TYPES).find((type) => IMAGE_TYPES[type] === match[1]) ?? null;
}
