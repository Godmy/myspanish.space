export function groupsFaqState() {
    let openId = $state<number | null>(null);
    function toggle(id: number) {
        openId = openId === id ? null : id;
    }
    return {
        get openId() { return openId; }, set openId(value) { openId = value; },
        toggle
    };
}
export default groupsFaqState;
