import Component from '$lib/landing/component/organism/benefits/index.svelte';
import type { RecipeBenefits } from '$lib/landing/interface/recipe/benefits/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'benefits', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {} } satisfies ContractStory<RecipeBenefits>;
