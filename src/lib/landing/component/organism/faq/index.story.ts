import Component from '$lib/landing/component/organism/faq/index.svelte';
import type { RecipeFaq } from '$lib/landing/interface/recipe/faq/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'faq', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "items": [
            {
                "id": 1,
                "question": "Как открыть вопрос?",
                "answer": "Нажмите на заголовок ещё раз, чтобы свернуть ответ."
            }
        ]
    } } satisfies ContractStory<RecipeFaq>;
