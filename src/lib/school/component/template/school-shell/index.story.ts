import Component from '$lib/school/component/template/school-shell/index.svelte';
import type { RecipeSchoolShell } from '$lib/school/interface/recipe/school-shell/index';
import type { ContractStory } from '$stylist/html/interface/contract/story';
export default { component: Component, title: 'school-shell', description: 'Оболочка с демонстрационным содержимым.' } satisfies ContractStory<RecipeSchoolShell>;
