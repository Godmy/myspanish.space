import Component from '$lib/bots/component/organism/bot-history-filters/index.svelte';
import data from '$lib/bots/data/json/bot-admin-demo/index.json';
import type { RecipeBotHistoryFilters } from '$lib/bots/interface/recipe/bot-history-filters/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'bot-history-filters', description: 'Демонстрационные данные без снимка production.', args: { data } } satisfies ContractStory<RecipeBotHistoryFilters>;
