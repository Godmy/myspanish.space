import type { BotAdminData } from '$lib/bots/type/object/bot-admin-data/index';
export interface SlotBotHistoryFilters {
    data: BotAdminData;
    onsubmit: () => void;
}
