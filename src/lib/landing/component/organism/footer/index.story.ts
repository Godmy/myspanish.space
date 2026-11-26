import Component from '$lib/landing/component/organism/footer/index.svelte';
import type { RecipeFooter } from '$lib/landing/interface/recipe/footer/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'footer', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "telegramLink": "https://example.com/contact",
        "contactEmail": "demo@example.com"
    } } satisfies ContractStory<RecipeFooter>;
