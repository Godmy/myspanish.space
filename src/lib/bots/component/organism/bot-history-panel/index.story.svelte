<script lang="ts">
	import Component from '$lib/bots/component/organism/bot-history-panel/index.svelte';
	import type { RecipeBotHistoryPanel } from '$lib/bots/interface/recipe/bot-history-panel/index';
	let args: Omit<RecipeBotHistoryPanel, 'onValueChange'> = $props();
</script>
<Component {...args} onValueChange={() => {}} />
