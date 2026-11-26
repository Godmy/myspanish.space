import type { FaqItem } from '$lib/landing/type/object/faq-item/index';
export interface SlotLandingFaqItem {
    item: FaqItem;
    open: boolean;
    ontoggle: (id: number) => void;
}
