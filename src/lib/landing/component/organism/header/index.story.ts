import Component from '$lib/landing/component/organism/header/index.svelte';
import type { RecipeHeader } from '$lib/landing/interface/recipe/header/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'header', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "sections": [
            "for-whom",
            "program",
            "price",
            "faq"
        ]
    } } satisfies ContractStory<RecipeHeader>;
