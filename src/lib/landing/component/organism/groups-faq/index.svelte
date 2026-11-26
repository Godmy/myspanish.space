<script lang="ts">
	import LandingFaqItem from '$lib/landing/component/molecule/landing-faq-item/index.svelte';
	import items from '$lib/landing/data/json/groups-faq-items/index.json';
	import createState from '$lib/landing/component/organism/groups-faq/state.svelte';
	const state = createState();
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
