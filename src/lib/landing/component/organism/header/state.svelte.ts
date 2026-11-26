import { page } from '$app/state';
import { track } from '$lib/analytics/function/async-post/track/index';
import { SCHOOL_LOCALE_NAME } from '$stylist/spanish/const/record/school-locale-name';
import { SCHOOL_MENU_TEXT } from '$stylist/spanish/const/record/school-menu-text';
import { createSchoolMenu } from '$stylist/spanish/function/create/school-menu';
import type { SchoolLocale } from '$stylist/spanish/type/alias/school-locale';
import type { RecipeHeader } from '$lib/landing/interface/recipe/header/index';
import DESKTOP_SECTIONS from '$lib/landing/data/json/header-desktop-sections/index.json';
export function headerState(getProps: () => RecipeHeader) {
    const props = $derived(getProps());
    let menuOpen = $state(false);
    const locale = $derived<SchoolLocale>(page.data.locale ?? 'ru');
    const viewer = $derived(page.data.viewer ?? null);
    const text = $derived(SCHOOL_MENU_TEXT[locale]);
    const returnTo = $derived(page.url.pathname + page.url.search);
    const menu = $derived(createSchoolMenu({
        locale,
        role: viewer?.role,
        sections: props.sections,
        telegramLink: page.data.settings?.telegram_link ?? 'https://t.me/mamaespanola'
    }));
    const locales = Object.keys(SCHOOL_LOCALE_NAME) as SchoolLocale[];
    const sectionLinks = $derived(menu.links.page.filter((link) => DESKTOP_SECTIONS.includes(link.href.slice(1))));
    const courseLinks = $derived(menu.links.learn.filter((link) => link.href !== page.url.pathname && link.id !== 'travel'));
    function handleCtaClick(buttonId: string) {
        track('cta_click', { button_id: buttonId, section_id: 'header' });
    }
    return {
        get menuOpen() { return menuOpen; }, set menuOpen(value) { menuOpen = value; },
        get locale() { return locale; },
        get viewer() { return viewer; },
        get text() { return text; },
        get returnTo() { return returnTo; },
        get menu() { return menu; },
        get sectionLinks() { return sectionLinks; },
        get courseLinks() { return courseLinks; },
        handleCtaClick,
        get locales() { return locales; }
    };
}
export default headerState;
