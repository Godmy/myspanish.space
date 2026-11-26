import Component from '$lib/landing/component/organism/kids-pricing/index.svelte';
import type { RecipeKidsPricing } from '$lib/landing/interface/recipe/kids-pricing/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-pricing', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsPricing>;
