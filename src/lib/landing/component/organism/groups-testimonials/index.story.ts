import Component from '$lib/landing/component/organism/groups-testimonials/index.svelte';
import type { RecipeGroupsTestimonials } from '$lib/landing/interface/recipe/groups-testimonials/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'groups-testimonials', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeGroupsTestimonials>;
