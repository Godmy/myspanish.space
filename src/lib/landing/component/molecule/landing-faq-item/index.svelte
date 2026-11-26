<script lang="ts">
	import type { RecipeLandingFaqItem } from '$lib/landing/interface/recipe/landing-faq-item/index';
	let { item, open, ontoggle }: RecipeLandingFaqItem = $props();
</script>
<div class="faq-item" class:open={open}>
					<button
						class="faq-question"
						onclick={() => ontoggle(item.id)}
						aria-expanded={open}
					>
						<span>{item.question}</span>
						<span class="faq-icon" aria-hidden="true">
							<svg
								width="18"
								height="18"
								viewBox="0 0 18 18"
								fill="none"
								style="transition: transform 0.25s ease; transform: rotate({open ? '45deg' : '0deg'})"
							>
								<path
									d="M9 3v12M3 9h12"
									stroke="currentColor"
									stroke-width="2"
									stroke-linecap="round"
								/>
							</svg>
						</span>
					</button>
					{#if open}
						<div class="faq-answer">
							<p>{item.answer}</p>
						</div>
					{/if}
				</div>
<style>

	.faq-item {
		background: white;
		border: 1.5px solid var(--color-border);
		border-radius: var(--radius-md);
		overflow: hidden;
		transition: border-color 0.2s ease, box-shadow 0.2s ease;
	}
	.faq-item.open {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 3px rgba(var(--color-primary-rgb), 0.08);
	}
	.faq-question {
		width: 100%;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 1.3rem 1.6rem;
		background: none;
		border: none;
		cursor: pointer;
		text-align: left;
		font-size: 1rem;
		font-weight: 600;
		color: var(--color-text);
		font-family: var(--font-sans);
		transition: background 0.15s ease;
		min-height: 60px;
	}
	.faq-question:hover {
		background: var(--color-surface);
	}
	.faq-icon {
		color: var(--color-primary);
		flex-shrink: 0;
		display: flex;
		align-items: center;
	}
	.faq-answer {
		padding: 0 1.6rem 1.4rem;
	}
	.faq-answer p {
		margin: 0;
		font-size: 0.95rem;
		color: var(--color-text-muted);
		line-height: 1.7;
	}
</style>
