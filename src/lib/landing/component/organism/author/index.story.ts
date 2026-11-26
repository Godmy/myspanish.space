import Component from '$lib/landing/component/organism/author/index.svelte';
import type { RecipeAuthor } from '$lib/landing/interface/recipe/author/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'author', description: 'Локальная секция прежнего лендинга. Пример для проверки композиции; не включён в действующие маршруты.', args: {
        "authorPhotoUrl": ""
    } } satisfies ContractStory<RecipeAuthor>;
