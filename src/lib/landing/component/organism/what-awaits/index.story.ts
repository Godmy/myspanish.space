import Component from '$lib/landing/component/organism/what-awaits/index.svelte';
import type { RecipeWhatAwaits } from '$lib/landing/interface/recipe/what-awaits/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'what-awaits', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeWhatAwaits>;
