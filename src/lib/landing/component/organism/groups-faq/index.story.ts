import Component from '$lib/landing/component/organism/groups-faq/index.svelte';
import type { RecipeGroupsFaq } from '$lib/landing/interface/recipe/groups-faq/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-faq', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsFaq>;
