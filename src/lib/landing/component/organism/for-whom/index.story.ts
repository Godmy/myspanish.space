import Component from '$lib/landing/component/organism/for-whom/index.svelte';
import type { RecipeForWhom } from '$lib/landing/interface/recipe/for-whom/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'for-whom', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeForWhom>;
