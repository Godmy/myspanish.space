import Component from '$lib/landing/component/organism/groups-hero/index.svelte';
import type { RecipeGroupsHero } from '$lib/landing/interface/recipe/groups-hero/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-hero', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsHero>;
