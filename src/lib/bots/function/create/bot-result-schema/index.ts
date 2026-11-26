import { createColumn } from '$stylist/table/function/create/column';
export function createBotResultSchema() {
 return [
    createColumn<Record<string, unknown>>('id', { cell: 'text', header: 'Прохождение', sortable: true }),
    createColumn<Record<string, unknown>>('student', { cell: 'text', header: 'Ученик', sortable: true }),
    createColumn<Record<string, unknown>>('userId', { cell: 'text', header: 'Telegram ID', sortable: true }),
    createColumn<Record<string, unknown>>('score', { cell: 'text', header: 'Балл', sortable: true }),
    createColumn<Record<string, unknown>>('bucket', { cell: 'text', header: 'Результат / режим', sortable: true }),
    createColumn<Record<string, unknown>>('status', { cell: 'pill', header: 'Статус', sortable: true }),
    createColumn<Record<string, unknown>>('answers', { cell: 'text', header: 'Верно / ответов', sortable: true }),
    createColumn<Record<string, unknown>>('source', { cell: 'text', header: 'Источник', sortable: true }),
    createColumn<Record<string, unknown>>('started', { cell: 'text', header: 'Старт (UTC)', sortable: true }),
    createColumn<Record<string, unknown>>('finished', { cell: 'text', header: 'Финиш (UTC)', sortable: true }),
];
}
