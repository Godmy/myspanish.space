import Component from '$lib/landing/component/organism/program/index.svelte';
import type { RecipeProgram } from '$lib/landing/interface/recipe/program/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'program', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeProgram>;
