import type { ComputeIntersectAll } from '$stylist/theme/type/compute/intersect-all';
import type { SlotLessonBoard } from '$lib/board/interface/slot/lesson-board/index';
export type RecipeLessonBoard = ComputeIntersectAll<[
    SlotLessonBoard
]>;
