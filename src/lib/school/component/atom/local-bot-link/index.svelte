<script lang="ts">
	import { dev } from '$app/environment';
	import { page } from '$app/state';
</script>
{#if dev && ['localhost', '127.0.0.1', '[::1]'].includes(page.url.hostname) && !page.url.pathname.startsWith('/admin')}
	<a class="local-bot-link" href="/admin">Статистика ботов</a>
{/if}

<style>
	.local-bot-link {
		position: fixed;
		inset: auto 1rem 1rem auto;
		z-index: 100;
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border-primary, #e5d5c7);
		border-radius: 0.75rem;
		background: var(--color-background-raised, #ffffff);
		color: var(--color-text-primary, #262126);
		font-size: 0.875rem;
		font-weight: 700;
		text-decoration: none;
		box-shadow: 0 4px 16px rgb(0 0 0 / 0.12);
	}
</style>
