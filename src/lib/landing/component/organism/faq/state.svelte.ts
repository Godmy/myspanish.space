import type { RecipeFaq } from '$lib/landing/interface/recipe/faq/index';
export function faqState(getProps: () => RecipeFaq) {
    const props = $derived(getProps());
    let openId = $state<number | null>(null);
    function toggle(id: number) {
        openId = openId === id ? null : id;
    }
    return {
        get openId() { return openId; }, set openId(value) { openId = value; },
        toggle
    };
}
export default faqState;
