import Component from '$lib/board/component/page/lesson-board/index.svelte';
import type { RecipeLessonBoard } from '$lib/board/interface/recipe/lesson-board/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'lesson-board', args: { "data": { "locale": "ru", "students": [], "board": null } } } satisfies ContractStory<RecipeLessonBoard>;
