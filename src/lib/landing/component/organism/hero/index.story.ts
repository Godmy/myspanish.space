import Component from '$lib/landing/component/organism/hero/index.svelte';
import type { RecipeHero } from '$lib/landing/interface/recipe/hero/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'hero', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeHero>;
