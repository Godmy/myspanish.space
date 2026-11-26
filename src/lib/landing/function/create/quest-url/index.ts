import { QUEST_URL } from '$lib/landing/const/value/quest-url/index';
export function questUrl(source: string): string { return `${QUEST_URL}?start=quiz_${source}`; }
