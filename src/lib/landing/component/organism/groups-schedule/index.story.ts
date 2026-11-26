import Component from '$lib/landing/component/organism/groups-schedule/index.svelte';
import type { RecipeGroupsSchedule } from '$lib/landing/interface/recipe/groups-schedule/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-schedule', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsSchedule>;
