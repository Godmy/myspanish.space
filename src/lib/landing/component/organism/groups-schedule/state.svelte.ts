import { track } from '$lib/analytics/function/async-post/track/index';
import tabs from '$lib/landing/data/json/groups-schedule-tabs/index.json';
export function groupsScheduleState() {
    let activeTab = $state(tabs[0].id);
    function selectTab(id: string) {
        activeTab = id;
        track('tab_click', { button_id: `groups-schedule-${id}`, section_id: 'schedule' });
    }
    let activeRows = $derived(tabs.find((t) => t.id === activeTab)?.rows ?? []);
    return {
        get activeTab() { return activeTab; }, set activeTab(value) { activeTab = value; },
        selectTab,
        get activeRows() { return activeRows; }, set activeRows(value) { activeRows = value; }
    };
}
export default groupsScheduleState;
