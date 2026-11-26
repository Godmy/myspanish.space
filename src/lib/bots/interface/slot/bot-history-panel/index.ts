import type { BotAdminData } from '$lib/bots/type/object/bot-admin-data/index';
export interface SlotBotHistoryPanel {
    data: BotAdminData;
    selectedTab: string;
    onValueChange: (id: string) => void;
}
