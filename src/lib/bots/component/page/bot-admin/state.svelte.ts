export function botAdminState() {
    let selectedTab = $state('results');
    function handleTabChange(id: string) { selectedTab = id; }
    return { get selectedTab() { return selectedTab; }, set selectedTab(value) { selectedTab = value; }, handleTabChange };
}
export default botAdminState;
