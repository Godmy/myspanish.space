import Component from '$lib/landing/component/organism/kids-results/index.svelte';
import type { RecipeKidsResults } from '$lib/landing/interface/recipe/kids-results/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-results', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsResults>;
