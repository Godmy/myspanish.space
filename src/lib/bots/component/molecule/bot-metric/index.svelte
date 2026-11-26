<script lang="ts">
	import type { RecipeBotMetric } from '$lib/bots/interface/recipe/bot-metric/index';
	let { label, value }: RecipeBotMetric = $props();
</script>
<div class="metric"><span>{label}</span><strong>{value}</strong></div>
