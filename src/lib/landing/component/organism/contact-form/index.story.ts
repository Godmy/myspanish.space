import Component from '$lib/landing/component/organism/contact-form/index.svelte';
import type { RecipeContactForm } from '$lib/landing/interface/recipe/contact-form/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'contact-form', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeContactForm>;
