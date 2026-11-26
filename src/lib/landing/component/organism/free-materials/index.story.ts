import Component from '$lib/landing/component/organism/free-materials/index.svelte';
import type { RecipeFreeMaterials } from '$lib/landing/interface/recipe/free-materials/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'free-materials', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "telegramLink": "https://example.com/contact"
    } } satisfies ContractStory<RecipeFreeMaterials>;
