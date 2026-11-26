import Component from '$lib/bots/component/organism/bot-history-panel/index.svelte';
import data from '$lib/bots/data/json/bot-admin-demo/index.json';
import type { RecipeBotHistoryPanel } from '$lib/bots/interface/recipe/bot-history-panel/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'bot-history-panel', description: 'Демонстрационные данные без снимка production.', args: { data, selectedTab: 'results' } } satisfies ContractStory<RecipeBotHistoryPanel>;
