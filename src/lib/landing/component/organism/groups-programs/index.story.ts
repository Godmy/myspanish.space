import Component from '$lib/landing/component/organism/groups-programs/index.svelte';
import type { RecipeGroupsPrograms } from '$lib/landing/interface/recipe/groups-programs/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-programs', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsPrograms>;
