<script lang="ts">
	import type { RecipeBotAdminFrame } from '$lib/bots/interface/recipe/bot-admin-frame/index';
	let { children }: RecipeBotAdminFrame = $props();
</script>
<main class="admin-page">{@render children()}</main>
<style>
	.admin-page {
		--color-bg: var(--color-background-primary, #fffaf3);
		--color-surface: var(--color-background-raised, #ffffff);
		--color-text: var(--color-text-primary, #262126);
		--color-muted: var(--color-text-secondary, #66534c);
		--color-primary: var(--color-primary-600, #b9321d);
		--color-accent: var(--color-primary-500, #da4425);
		--color-border: var(--color-border-primary, #e5d5c7);
		--radius-sm: 0.75rem;
		--radius-md: 1rem;
		--font-display: 'Golos Text', 'Segoe UI', sans-serif;
		min-height: 100vh;
		padding: clamp(1rem, 2vw, 2rem);
		background:
			linear-gradient(180deg, rgb(18 36 50 / 0.08), transparent 280px),
			var(--color-bg);
		color: var(--color-text);
	}

	.admin-page :global(.admin-header),
	.admin-page :global(.metrics),
	.admin-page :global(.workspace),
	.admin-page :global(.filters),
	.admin-page :global(.data-source),
	.admin-page :global(.notice) {
		width: 100%;
		margin-inline: 0;
	}

	.admin-page :global(.admin-header) {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1.5rem;
		margin-bottom: 1.25rem;
	}

	.admin-page :global(.data-source) {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.75rem;
		margin-bottom: 1.25rem;
		color: var(--color-muted);
		font-size: 0.875rem;
	}

	.admin-page :global(.admin-title) {
		display: grid;
		gap: 0.35rem;
	}

	.admin-page :global(.admin-kicker) {
		color: var(--color-primary);
		font-size: 0.875rem;
		font-weight: 800;
		letter-spacing: 0;
		text-transform: uppercase;
	}

	.admin-page :global(h1),
	.admin-page :global(h2),
	.admin-page :global(p) {
		margin: 0;
	}

	.admin-page :global(h1) {
		font-family: var(--font-display);
		font-size: clamp(2rem, 4vw, 3.35rem);
		line-height: 1;
	}

	.admin-page :global(h2) {
		font-size: 1.05rem;
		line-height: 1.25;
	}

	.admin-page :global(p) {
		color: var(--color-muted);
		line-height: 1.55;
	}

	.admin-page :global(.admin-user) {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		flex-wrap: wrap;
		gap: 0.65rem;
		min-width: min(100%, 280px);
		color: var(--color-muted);
		font-size: 0.92rem;
	}

	.admin-page :global(.logout-link) {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 2.1rem;
		padding: 0 0.85rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text);
		font-weight: 700;
		text-decoration: none;
	}

	.admin-page :global(.notice) {
		display: grid;
		gap: 0.2rem;
		margin-bottom: 1rem;
		padding: 0.85rem 1rem;
		border: 1px solid color-mix(in srgb, var(--color-accent) 36%, var(--color-border));
		border-radius: var(--radius-sm);
		background: color-mix(in srgb, var(--color-accent) 10%, var(--color-surface));
	}

	.admin-page :global(.notice span) {
		color: var(--color-muted);
	}

	.admin-page :global(.filters) {
		display: flex;
		align-items: end;
		flex-wrap: wrap;
		gap: 0.85rem;
		margin-bottom: 1rem;
	}

	.admin-page :global(.filters label) {
		display: grid;
		gap: 0.35rem;
		font-size: 0.875rem;
		flex: 1 1 180px;
	}

	.admin-page :global(.filters input),
	.admin-page :global(.filters select),
	.admin-page :global(.filters button) {
		min-height: 2.75rem;
		padding: 0.65rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
	}

	.admin-page :global(.filters select) {
		appearance: none;
		padding-right: 2.25rem;
		background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='m4 6 4 4 4-4' fill='none' stroke='%2364748b' stroke-width='2'/%3E%3C/svg%3E");
		background-repeat: no-repeat;
		background-position: right 0.75rem center;
	}

	.admin-page :global(.filters button) {
		cursor: pointer;
		font-weight: 700;
	}

	.admin-page :global(.pagination) {
		display: flex;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 1rem;
		margin-top: 1rem;
	}

	.admin-page :global(.pagination a) {
		color: var(--color-primary);
	}

	.admin-page :global(.metrics) {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0.75rem;
		margin-bottom: 1rem;
	}

	.admin-page :global(.metric) {
		display: grid;
		gap: 0.35rem;
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-surface);
	}

	.admin-page :global(.metric span) {
		color: var(--color-muted);
		font-size: 0.875rem;
		font-weight: 700;
	}

	.admin-page :global(.metric strong) {
		font-family: var(--font-display);
		font-size: 2rem;
		line-height: 1;
	}

	.admin-page :global(.workspace) {
		padding: 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		box-shadow: 0 18px 48px rgb(15 23 42 / 0.08);
	}

	.admin-page :global(.workspace .c-tabs.admin-tabs) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-items: stretch;
		width: 100%;
		min-width: 0;
		gap: 1rem;
	}

	.admin-page :global(.workspace .c-tab-list) {
		width: fit-content;
		max-width: 100%;
		flex-wrap: wrap;
		padding: 0.25rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg);
	}

	.admin-page :global(.workspace .c-tab-list .c-tab) {
		border-radius: calc(var(--radius-sm) - 2px);
		border-bottom: 0;
	}

	.admin-page :global(.workspace .c-tab-list .c-tab[data-active]) {
		background: var(--color-surface);
		color: var(--color-primary);
		box-shadow: 0 1px 4px rgb(15 23 42 / 0.08);
	}

	.admin-page :global(.workspace .c-tab-panels),
	.admin-page :global(.workspace .c-tab-panel) {
		margin-top: 0;
		min-width: 0;
		width: 100%;
	}

	.admin-page :global(.panel-head) {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		margin-bottom: 0.85rem;
	}

	.admin-page :global(.workspace .c-data-table) {
		width: 100%;
		max-width: 100%;
		border-color: var(--color-border);
		background: var(--color-surface);
	}

	.admin-page :global(.workspace .c-data-table table) {
		width: 100%;
		min-width: 1280px;
	}

	@media (max-width: 820px) {
		.admin-page {
			padding: 1rem;
		}

		.admin-page :global(.admin-header),
		.admin-page :global(.panel-head) {
			flex-direction: column;
		}

		.admin-page :global(.admin-user) {
			justify-content: flex-start;
		}

		.admin-page :global(.metrics) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 520px) {
		.admin-page :global(.metrics) {
			grid-template-columns: 1fr;
		}

		.admin-page :global(.workspace) {
			padding: 0.75rem;
		}
	}
</style>
