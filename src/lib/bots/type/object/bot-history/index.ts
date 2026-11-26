import type { BotDefinition } from '$lib/bots/type/object/bot-definition/index';
export type BotHistory = {
    filters: {
        bot: string;
        status: string;
        search: string;
        page: number;
    };
    bot: BotDefinition;
    rows: Record<string, unknown>[];
    total: number;
    users: number;
    completed: number;
    average: number | null;
    page: number;
    pages: number;
    pageSize: number;
    error: string | null;
};
