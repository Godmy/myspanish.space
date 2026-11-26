export function travelHeroState() {
    let visualEl: HTMLDivElement | undefined = $state();
    let px = $state(0);
    let py = $state(0);
    function handlePointerMove(e: PointerEvent) {
        if (!visualEl)
            return;
        const rect = visualEl.getBoundingClientRect();
        px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    function handlePointerLeave() {
        px = 0;
        py = 0;
    }
    return {
        get visualEl() { return visualEl; }, set visualEl(value) { visualEl = value; },
        get px() { return px; }, set px(value) { px = value; },
        get py() { return py; }, set py(value) { py = value; },
        handlePointerMove,
        handlePointerLeave
    };
}
export default travelHeroState;
