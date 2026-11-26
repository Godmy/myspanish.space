import Component from '$lib/landing/component/organism/groups-format/index.svelte';
import type { RecipeGroupsFormat } from '$lib/landing/interface/recipe/groups-format/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-format', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsFormat>;
