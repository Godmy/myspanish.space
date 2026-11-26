import Component from '$lib/landing/component/organism/travel-hero/index.svelte';
import type { RecipeTravelHero } from '$lib/landing/interface/recipe/travel-hero/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'travel-hero', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeTravelHero>;
