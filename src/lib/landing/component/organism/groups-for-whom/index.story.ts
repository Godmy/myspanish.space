import Component from '$lib/landing/component/organism/groups-for-whom/index.svelte';
import type { RecipeGroupsForWhom } from '$lib/landing/interface/recipe/groups-for-whom/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-for-whom', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsForWhom>;
