import Component from '$lib/landing/component/organism/kids-programs/index.svelte';
import type { RecipeKidsPrograms } from '$lib/landing/interface/recipe/kids-programs/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-programs', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsPrograms>;
