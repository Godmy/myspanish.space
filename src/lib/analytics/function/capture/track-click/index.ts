import { track } from '$lib/analytics/function/async-post/track/index';
export function trackClick(el: HTMLElement): void {
    const buttonId = el.dataset.trackId;
    const sectionId = el.closest('[data-section]')?.getAttribute('data-section') ?? undefined;
    if (buttonId) {
        track('cta_click', { button_id: buttonId, ...(sectionId ? { section_id: sectionId } : {}) });
    }
}
