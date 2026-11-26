export function programState() {
    let expanded = $state(false);
    return {
        get expanded() { return expanded; }, set expanded(value) { expanded = value; }
    };
}
export default programState;
