<script lang="ts">
	import DataTable from '$stylist/table/component/organism/data-table/index.svelte';
	import Tabs from '$stylist/dialog/component/molecule/tabs/index.svelte';
	import TabList from '$stylist/dialog/component/atom/tab-list/index.svelte';
	import Tab from '$stylist/dialog/component/atom/tab/index.svelte';
	import TabPanels from '$stylist/dialog/component/atom/tab-panels/index.svelte';
	import TabPanel from '$stylist/dialog/component/atom/tab-panel/index.svelte';
	import { botHistoryPageLink } from '$lib/bots/function/create/bot-history-page-link/index';
	import type { RecipeBotHistoryPanel } from '$lib/bots/interface/recipe/bot-history-panel/index';
	let { data, selectedTab, onValueChange }: RecipeBotHistoryPanel = $props();
	const questionRows = $derived(data.questions as Record<string, unknown>[]);
	const resultRows = $derived(data.history.rows as Record<string, unknown>[]);
	import { createBotQuestionSchema } from '$lib/bots/function/create/bot-question-schema/index';
	import { createBotResultSchema } from '$lib/bots/function/create/bot-result-schema/index';
	const questionSchema = $derived(createBotQuestionSchema());
	const resultSchema = $derived(createBotResultSchema());
</script>
<section class="workspace">
		<Tabs selectedId={selectedTab} onValueChange={onValueChange} class="admin-tabs">
			<TabList class="admin-tab-list">
				<Tab id="results">Прохождения</Tab>
				<Tab id="questions">Вопросы квеста</Tab>
			</TabList>

			<TabPanels class="admin-panels">
				<TabPanel id="questions">
					<div class="panel-head">
						<div>
							<h2>Вопросы tesoro-v1</h2>
							<p>{data.questionsError ? 'Справочник вопросов пока недоступен' : `${data.questions.length} вопросов · 4 варианта на вопрос`}</p>
						</div>
					</div>

					{#if data.questionsError}
						<p role="status">{data.questionsError}</p>
					{:else}
						<DataTable data={questionRows} schema={questionSchema} maxHeight="64vh" />
					{/if}
				</TabPanel>

				<TabPanel id="results">
					<div class="panel-head">
						<div>
							<h2>{data.history.bot.label}: прохождения учеников</h2>
							<p>Все попытки, включая повторные и незавершённые. По {data.history.pageSize} на странице.</p>
						</div>
					</div>

					{#if !data.history.error}
						{#if resultRows.length}
							<DataTable data={resultRows} schema={resultSchema} maxHeight="64vh" />
						{:else}
							<p role="status">Прохождений по выбранным условиям нет.</p>
						{/if}
						<nav class="pagination" aria-label="Страницы истории">
							{#if data.history.page > 1}<a href={botHistoryPageLink(data.history.filters, data.history.page - 1)}>Назад</a>{/if}
							<span>Страница {data.history.page} из {data.history.pages} · Найдено: {data.history.total}</span>
							{#if data.history.page < data.history.pages}<a href={botHistoryPageLink(data.history.filters, data.history.page + 1)}>Далее</a>{/if}
						</nav>
					{/if}
				</TabPanel>
			</TabPanels>
		</Tabs>
	</section>
