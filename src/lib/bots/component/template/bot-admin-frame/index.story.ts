import Component from '$lib/bots/component/template/bot-admin-frame/index.svelte';
import type { RecipeBotAdminFrame } from '$lib/bots/interface/recipe/bot-admin-frame/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'bot-admin-frame', description: 'Оболочка с демонстрационным содержимым.' } satisfies ContractStory<RecipeBotAdminFrame>;
