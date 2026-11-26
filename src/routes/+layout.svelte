<script lang="ts">
 import '../school.css';
 import SchoolShell from '$lib/school/component/template/school-shell/index.svelte';
 import type { LayoutProps } from './$types';
 let { children }: LayoutProps = $props();
</script>
<SchoolShell>{@render children()}</SchoolShell>
