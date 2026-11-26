import type { ComputeIntersectAll } from '$stylist/theme/type/compute/intersect-all';
import type { SlotBotMetric } from '$lib/bots/interface/slot/bot-metric/index';
export type RecipeBotMetric = ComputeIntersectAll<[
    SlotBotMetric
]>;
