<script lang="ts">
	import LandingFaqItem from '$lib/landing/component/molecule/landing-faq-item/index.svelte';
	import type { RecipeFaq } from '$lib/landing/interface/recipe/faq/index';
	import createState from '$lib/landing/component/organism/faq/state.svelte';
	let { items }: RecipeFaq = $props();
	const state = createState(() => ({ items }));
</script>

<section class="section" id="faq" data-section="faq">
	<div class="container">
		<div class="section-header">
			<div class="section-tag">FAQ</div>
			<h2 class="section-title">Частые вопросы</h2>
		</div>

		<div class="faq-list">
			{#each items as item}
				<LandingFaqItem {item} open={state.openId === item.id} ontoggle={state.toggle} />
			{/each}
		</div>
	</div>
</section>

<style>
	.faq-list {
		max-width: 780px;
		margin: 0 auto;
		display: flex;
		flex-direction: column;
		gap: 0.6rem;
	}







</style>
