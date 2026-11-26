import type { ComputeIntersectAll } from '$stylist/theme/type/compute/intersect-all';
import type { SlotFreeMaterials } from '$lib/landing/interface/slot/free-materials/index';
export type RecipeFreeMaterials = ComputeIntersectAll<[
    SlotFreeMaterials
]>;
