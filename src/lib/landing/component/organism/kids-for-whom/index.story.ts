import Component from '$lib/landing/component/organism/kids-for-whom/index.svelte';
import type { RecipeKidsForWhom } from '$lib/landing/interface/recipe/kids-for-whom/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-for-whom', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsForWhom>;
