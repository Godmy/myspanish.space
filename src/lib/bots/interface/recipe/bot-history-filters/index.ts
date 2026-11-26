import type { ComputeIntersectAll } from '$stylist/theme/type/compute/intersect-all';
import type { SlotBotHistoryFilters } from '$lib/bots/interface/slot/bot-history-filters/index';
export type RecipeBotHistoryFilters = ComputeIntersectAll<[
    SlotBotHistoryFilters
]>;
