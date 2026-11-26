import Component from '$lib/landing/component/molecule/landing-faq-item/index.svelte';
import type { RecipeLandingFaqItem } from '$lib/landing/interface/recipe/landing-faq-item/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'landing-faq-item', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "item": {
            "id": 1,
            "question": "Открытый вопрос",
            "answer": "Демонстрационный ответ"
        },
        "open": true
    } } satisfies ContractStory<RecipeLandingFaqItem>;
