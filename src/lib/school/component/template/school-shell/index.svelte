<script lang="ts">
	import ThemeProvider from '$stylist/theme/component/atom/theme-provider/index.svelte';
	import { SCHEME_SPANISH } from '$stylist/theme/const/record/scheme-spanish';
	import { ManagerThemeCSS } from '$stylist/theme/class/manager/theme-css';
	import type { RecipeSchoolShell } from '$lib/school/interface/recipe/school-shell/index';
	import LocalBotLink from '$lib/school/component/atom/local-bot-link/index.svelte';
	let { children }: RecipeSchoolShell = $props();
</script>

<svelte:head>
	{@html `<style id="school-theme">${ManagerThemeCSS.generateCSS(SCHEME_SPANISH.light)}</style>`}
</svelte:head>

<ThemeProvider themeScheme="spanish" themeMode="light">{@render children()}</ThemeProvider>

<LocalBotLink />
