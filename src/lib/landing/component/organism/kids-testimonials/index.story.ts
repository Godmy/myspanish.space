import Component from '$lib/landing/component/organism/kids-testimonials/index.svelte';
import type { RecipeKidsTestimonials } from '$lib/landing/interface/recipe/kids-testimonials/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'kids-testimonials', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeKidsTestimonials>;
