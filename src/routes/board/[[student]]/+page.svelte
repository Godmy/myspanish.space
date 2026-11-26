<script lang="ts">
 import LessonBoard from '$lib/board/component/page/lesson-board/index.svelte';
 import type { PageData } from './$types';
 let { data }: { data: PageData } = $props();
</script>
<LessonBoard {data} />
