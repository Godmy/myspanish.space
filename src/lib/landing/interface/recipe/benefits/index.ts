import type { ComputeIntersectAll } from '$stylist/theme/type/compute/intersect-all';
import type { SlotBenefits } from '$lib/landing/interface/slot/benefits/index';
export type RecipeBenefits = ComputeIntersectAll<[
    SlotBenefits
]>;
