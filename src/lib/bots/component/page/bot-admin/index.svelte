<script lang="ts">
	import BotHistoryPanel from '$lib/bots/component/organism/bot-history-panel/index.svelte';
	import BotHistoryFilters from '$lib/bots/component/organism/bot-history-filters/index.svelte';
	import BotAdminFrame from '$lib/bots/component/template/bot-admin-frame/index.svelte';
	import Badge from '$stylist/typography/component/atom/badge/index.svelte';
	import type { RecipeBotAdmin } from '$lib/bots/interface/recipe/bot-admin/index';
	import createState from '$lib/bots/component/page/bot-admin/state.svelte';
	let { data }: RecipeBotAdmin = $props();
	const state = createState();
	const snapshotDate = $derived(data.snapshotAt ? new Intl.DateTimeFormat('ru-RU', {
	    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Moscow',
	}).format(new Date(data.snapshotAt)) : null);
	import BotMetric from '$lib/bots/component/molecule/bot-metric/index.svelte';
</script>


<svelte:head>
	<title>Статистика ботов | myspanish.space</title>
	<meta name="robots" content="noindex, nofollow" />
</svelte:head>

<BotAdminFrame>
	<header class="admin-header">
		<div class="admin-title">
			<div class="admin-kicker">myspanish.space</div>
			<h1>Статистика ботов</h1>
			<p>Прохождения и результаты учеников: квест, глаголы и фонетика</p>
		</div>
		<div class="admin-user">
			<span>{data.user?.name}</span>
			{#if data.user?.uname}
				<Badge label={`@${data.user.uname}`} variant="neutral" size="sm" />
			{/if}
			<a class="logout-link" href="/">На сайт</a>
			{#if !data.localPreview}<a class="logout-link" href="/auth/logout">Выйти</a>{/if}
		</div>
	</header>

	{#if data.localPreview}
		<section class="data-source" aria-label="Источник данных">
			<Badge label="Локальный просмотр" variant="neutral" size="sm" />
			<span>{snapshotDate ? `Снимок production от ${snapshotDate} МСК · только чтение` : 'Данные production ещё не загружены'}</span>
		</section>
	{/if}

	<BotHistoryFilters {data} onsubmit={() => state.handleTabChange('results')} />

	{#if data.history.error}
		<section class="notice" data-kind="warning">
			<strong>История «{data.history.bot.label}» сейчас недоступна</strong>
			<span>{data.localPreview && data.snapshotError
				? 'Загрузите локальный снимок командой yarn bots:sync из каталога сайта.'
				: 'Не удалось загрузить данные. Попробуйте обновить страницу позже.'}</span>
		</section>
	{/if}

	<section class="metrics" aria-label="Итоги по выбранному боту и фильтрам">
		<BotMetric label="Пользователи" value={data.history.error ? '—' : data.history.users} />
		<BotMetric label="Прохождения" value={data.history.error ? '—' : data.history.total} />
		<BotMetric label="Завершено" value={data.history.error ? '—' : data.history.completed} />
		<BotMetric label="Средний балл завершённых" value={data.history.average === null ? '—' : `${data.history.average.toFixed(1)}/${data.history.bot.maxScore}`} />
	</section>

	<BotHistoryPanel {data} selectedTab={state.selectedTab} onValueChange={state.handleTabChange} />
</BotAdminFrame>
