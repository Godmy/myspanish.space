import Component from '$lib/bots/component/molecule/bot-metric/index.svelte';
import type { RecipeBotMetric } from '$lib/bots/interface/recipe/bot-metric/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'bot-metric', args: { "label": "Прохождения", "value": 12 } } satisfies ContractStory<RecipeBotMetric>;
