<script lang="ts">
	import type { RecipeBotHistoryFilters } from '$lib/bots/interface/recipe/bot-history-filters/index';
	let { data, onsubmit }: RecipeBotHistoryFilters = $props();
</script>
<form class="filters" method="GET" action="/admin" onsubmit={onsubmit}>
		<label>Бот
			<select name="bot" value={data.history.filters.bot}>
				{#each data.bots as bot}<option value={bot.id}>{bot.label}</option>{/each}
			</select>
		</label>
		<label>Статус
			<select name="status" value={data.history.filters.status}>
				<option value="">Все</option>
				<option value="started">Начато</option>
				<option value="completed">Завершено</option>
				<option value="abandoned">Прервано</option>
			</select>
		</label>
		<label>Ученик
			<input name="search" value={data.history.filters.search} placeholder="@username или Telegram ID" maxlength="100" />
		</label>
		<button type="submit">Показать</button>
	</form>
