import type { BotHistory } from '$lib/bots/type/object/bot-history/index';
export function botHistoryPageLink(filters: BotHistory['filters'], page: number) {
    return `/admin?${new URLSearchParams({ bot: filters.bot, status: filters.status, search: filters.search, page: String(page) })}`;
}
