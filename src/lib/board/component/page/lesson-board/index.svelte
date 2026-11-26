<script lang="ts">
	import SharedCanvas from '$stylist/canvas/component/organism/shared-canvas/index.svelte';
	import LocaleProvider from '$stylist/localization/component/atom/locale-provider/index.svelte';
	import type { RecipeLessonBoard } from '$lib/board/interface/recipe/lesson-board/index';
	import { TOKEN_STUDENT_TOOLS as STUDENT_TOOLS } from '$lib/board/const/array/student-tools/index';
	import { ROLE_NAMES } from '$lib/board/const/map/role-names/index';
	import createState from '$lib/board/component/page/lesson-board/state.svelte';
	let { data }: RecipeLessonBoard = $props();
	const state = createState(() => ({ data }));
</script>


<svelte:head>
	<title>{state.board ? `Доска · ${state.board.studentName}` : 'Доска урока'}</title>
</svelte:head>

<LocaleProvider locale={data.locale}>
	<main class="board-page">
		<header class="board-page__bar">
			<a class="board-page__back" href={data.students.length ? '/staff' : '/account'}>← Кабинет</a>
			{#if data.students.length}
				<nav class="board-page__students" aria-label="Доски учеников">
					{#each data.students as student (student.id)}
						<a href="/board/{student.id}" aria-current={student.id === state.board?.id ? 'page' : undefined}>
							{student.name}
						</a>
					{/each}
				</nav>
			{/if}
			{#if state.board && state.client}
				<h1 class="board-page__title">Доска · {state.board.studentName}</h1>
				<span class="board-page__status is-{state.client.status}">
					{state.client.status === 'online'
						? 'на связи'
						: state.client.status === 'connecting'
							? 'подключение…'
							: 'нет связи'}
				</span>
				<ul class="board-page__people" aria-label="Участники">
					{#each state.client.participants as person (person.connection)}
						<li style="--person: {person.color}">
							{person.name}{person.connection === state.client.connection ? ' (вы)' : ''}
							<small>{ROLE_NAMES[person.role]}</small>
						</li>
					{/each}
				</ul>
				{#if state.rights?.canPresent}
					<button
						type="button"
						class={['board-page__action', state.presenting && 'is-active']}
						aria-pressed={state.presenting}
						onclick={state.togglePresenting}
					>
						{state.presenting ? 'Все смотрят сюда · выключить' : 'Все смотрят сюда'}
					</button>
				{:else if state.presentedByOther}
					<button
						type="button"
						class={['board-page__action', state.following && 'is-active']}
						aria-pressed={state.following}
						onclick={() => (state.following = !state.following)}
					>
						{state.following
							? `Смотрю за: ${state.client.presenter?.name ?? 'преподаватель'}`
							: 'Вернуться к преподавателю'}
					</button>
				{/if}
			{/if}
		</header>

		{#if state.board && state.client}
			<div class="board-page__canvas" bind:clientHeight={state.canvasHeight}>
				<SharedCanvas
					height={Math.max(320, state.canvasHeight)}
					objects={state.client.objects}
					users={state.client.users}
					currentUserId={state.client.connection}
					role={state.rights?.role === 'teacher' ? 'teacher' : 'student'}
					readonly={!state.rights?.canEdit}
					allowedTools={state.rights?.role === 'teacher' ? undefined : STUDENT_TOOLS}
					view={state.followView}
					lockView={!!state.followView}
					onViewChange={state.viewChanged}
					onChange={(objects) => state.changeObjects(objects)}
					onLiveUpdate={(objects) => state.liveUpdate(objects)}
					onCursorMove={(point) => state.moveCursor(point)}
					onImageUpload={state.rights?.canEdit ? (file) => state.uploadImage(file) : undefined}
				/>
			</div>
			{#if state.client.notice}
				<p class="board-page__notice" role="status">{state.client.notice}</p>
			{/if}
		{:else}
			<section class="board-page__empty">
				<h1>Доска урока</h1>
				<p>
					{data.students.length
						? 'Выберите ученика сверху — откроется его доска.'
						: 'Доска пока недоступна: нет связанного ученика.'}
				</p>
			</section>
		{/if}
	</main>
</LocaleProvider>

<style>
	.board-page {
		display: flex;
		flex-direction: column;
		height: 100dvh;
		background: var(--color-background-primary, #fffaf5);
		color: var(--color-text-primary, #262126);
	}

	.board-page__bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.5rem 1rem;
		border-bottom: 1px solid var(--color-border-primary, #e5d5c7);
	}

	.board-page__title {
		margin: 0;
		font-size: 1.05rem;
	}

	.board-page__back,
	.board-page__students a {
		color: inherit;
		font-size: 0.875rem;
	}

	.board-page__students {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.board-page__students a[aria-current='page'] {
		font-weight: 700;
	}

	.board-page__status {
		font-size: 0.8rem;
		color: #8a6d00;
	}

	.board-page__status.is-online {
		color: #2f7d32;
	}

	.board-page__status.is-offline {
		color: #b3261e;
	}

	.board-page__people {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 0;
		padding: 0;
		list-style: none;
		font-size: 0.875rem;
	}

	.board-page__people li {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.board-page__people li::before {
		content: '';
		width: 0.65rem;
		height: 0.65rem;
		border-radius: 50%;
		background: var(--person);
	}

	.board-page__people small {
		opacity: 0.65;
	}

	.board-page__action {
		margin-left: auto;
		padding: 0.4rem 0.9rem;
		border: 1px solid var(--color-border-primary, #e5d5c7);
		border-radius: 999px;
		background: var(--color-background-raised, #ffffff);
		font: inherit;
		font-size: 0.875rem;
		cursor: pointer;
	}

	.board-page__action.is-active {
		border-color: #2563eb;
		background: #2563eb;
		color: #ffffff;
	}

	.board-page__canvas {
		flex: 1;
		min-height: 0;
	}

	.board-page__canvas :global(.c-shared-canvas.c-shared-canvas) {
		border-radius: 0;
	}

	.board-page__notice {
		position: fixed;
		left: 50%;
		bottom: 1.5rem;
		margin: 0;
		padding: 0.6rem 1rem;
		border-radius: 0.75rem;
		background: #262126;
		color: #ffffff;
		font-size: 0.875rem;
		transform: translateX(-50%);
	}

	.board-page__empty {
		margin: auto;
		max-width: 28rem;
		padding: 1rem;
		text-align: center;
	}
</style>
