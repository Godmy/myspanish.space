<script lang="ts">
	import Component from '$lib/bots/component/organism/bot-history-filters/index.svelte';
	import type { RecipeBotHistoryFilters } from '$lib/bots/interface/recipe/bot-history-filters/index';
	let args: Omit<RecipeBotHistoryFilters, 'onsubmit'> = $props();
</script>
<Component {...args} onsubmit={() => {}} />
