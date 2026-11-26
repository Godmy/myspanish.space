import Component from '$lib/landing/component/organism/kids-hero/index.svelte';
import type { RecipeKidsHero } from '$lib/landing/interface/recipe/kids-hero/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-hero', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsHero>;
