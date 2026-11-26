import Component from '$lib/school/component/atom/local-bot-link/index.svelte';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'local-bot-link', description: 'Ссылка видима только в dev на loopback-адресе вне /admin.' } satisfies ContractStory;
