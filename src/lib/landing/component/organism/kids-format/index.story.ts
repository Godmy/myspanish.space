import Component from '$lib/landing/component/organism/kids-format/index.svelte';
import type { RecipeKidsFormat } from '$lib/landing/interface/recipe/kids-format/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-format', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsFormat>;
