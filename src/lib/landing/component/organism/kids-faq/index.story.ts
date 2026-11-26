import Component from '$lib/landing/component/organism/kids-faq/index.svelte';
import type { RecipeKidsFaq } from '$lib/landing/interface/recipe/kids-faq/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-faq', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsFaq>;
