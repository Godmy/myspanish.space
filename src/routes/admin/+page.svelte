<script lang="ts">
 import BotAdmin from '$lib/bots/component/page/bot-admin/index.svelte';
 import type { PageData } from './$types';
 let { data }: { data: PageData } = $props();
</script>
<BotAdmin {data} />
