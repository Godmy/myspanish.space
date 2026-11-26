import type { BotDefinition } from '$lib/bots/type/object/bot-definition/index';
import type { BotHistory } from '$lib/bots/type/object/bot-history/index';
export type BotAdminData = {
    user: {
        name: string;
        uname?: string;
    } | null;
    bots: readonly BotDefinition[];
    history: BotHistory;
    questions: Record<string, unknown>[];
    questionsError: string | null;
    localPreview: boolean;
    snapshotAt: string | null;
    snapshotError: string | null;
};
