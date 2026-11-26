<script lang="ts">
	import Component from '$lib/landing/component/molecule/landing-faq-item/index.svelte';
	import type { RecipeLandingFaqItem } from '$lib/landing/interface/recipe/landing-faq-item/index';
	let args: Omit<RecipeLandingFaqItem, 'ontoggle'> = $props();
</script>
<Component {...args} ontoggle={() => {}} />
