import Component from '$lib/landing/component/organism/testimonials/index.svelte';
import type { RecipeTestimonials } from '$lib/landing/interface/recipe/testimonials/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'testimonials', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "testimonials": [
            {
                "id": 1,
                "author_name": "Демонстрационный отзыв",
                "content": "Пример отображения карточки, не отзыв клиента.",
                "rating": 4
            }
        ]
    } } satisfies ContractStory<RecipeTestimonials>;
