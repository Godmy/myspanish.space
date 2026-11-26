import Component from '$lib/bots/component/page/bot-admin/index.svelte';
import data from '$lib/bots/data/json/bot-admin-demo/index.json';
import type { RecipeBotAdmin } from '$lib/bots/interface/recipe/bot-admin/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'bot-admin', description: 'Демонстрационные данные без снимка production.', args: { data } } satisfies ContractStory<RecipeBotAdmin>;
