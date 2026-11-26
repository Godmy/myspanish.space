import { untrack } from 'svelte';
import type { CanvasView } from '$stylist/canvas/type/object/canvas-view';
import { BoardClient } from '$lib/board/board-client.svelte';
import { createSseTransport } from '$lib/board/function/create/sse-transport/index';
import { createSocketTransport } from '$lib/board/function/create/socket-transport/index';
import type { RecipeLessonBoard } from '$lib/board/interface/recipe/lesson-board/index';
export function lessonBoardState(getProps: () => RecipeLessonBoard) {
    const props = $derived(getProps());
    const board = $derived(props.data.board);
    const client = $derived(board
        ? new BoardClient(board.id, board.transport === 'socket' ? createSocketTransport(board.id) : createSseTransport(board.id))
        : null);
    // Rights the server changed during the lesson win over the ones the page was opened with.
    const rights = $derived(client?.rights ?? board?.rights ?? null);
    let presenting = $state(false);
    let following = $state(true);
    let ownView = $state<CanvasView | undefined>();
    let canvasHeight = $state(0);
    $effect(() => {
        const current = client;
        if (!current)
            return;
        return untrack(() => current.connect());
    });
    const presentation = $derived(client?.presentation ?? null);
    const presentedByOther = $derived(!!presentation && presentation.by !== client?.connection);
    const followView = $derived(presentedByOther && following ? presentation?.view : undefined);
    // A new presentation asks everybody to follow again.
    $effect(() => {
        if (presentation?.by)
            untrack(() => (following = true));
    });
    function viewChanged(view: CanvasView) {
        ownView = view;
        if (presenting)
            client?.present(view);
    }
    function togglePresenting() {
        presenting = !presenting;
        client?.present(presenting ? (ownView ?? null) : null);
    }
    function changeObjects(objects: import('$stylist/canvas/type/alias/canvas-object').CanvasObject[]) { client?.change(objects); }
    function liveUpdate(objects: import('$stylist/canvas/type/alias/canvas-object').CanvasObject[]) { client?.liveUpdate(objects); }
    function moveCursor(point: import('$stylist/canvas/interface/slot/point-2d').Point2D) { client?.moveCursor(point); }
    async function uploadImage(file: File) {
        const current = client;
        if (!current)
            throw new Error('Доска не подключена');
        return current.uploadImage(file);
    }
    return {
        changeObjects, liveUpdate, moveCursor, uploadImage,
        get canvasHeight() { return canvasHeight; }, set canvasHeight(value) { canvasHeight = value; },
        get board() { return board; },
        get client() { return client; },
        get rights() { return rights; },
        get presenting() { return presenting; }, set presenting(value) { presenting = value; },
        get following() { return following; }, set following(value) { following = value; },
        get presentation() { return presentation; },
        get presentedByOther() { return presentedByOther; },
        get followView() { return followView; }, viewChanged, togglePresenting
    };
}
export default lessonBoardState;
