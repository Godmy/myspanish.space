import Component from '$lib/landing/component/organism/pricing/index.svelte';
import type { RecipePricing } from '$lib/landing/interface/recipe/pricing/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'pricing', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "priceText": "Демонстрационная цена",
        "priceNote": "Уточняется",
        "telegramLink": "https://example.com/contact"
    } } satisfies ContractStory<RecipePricing>;
