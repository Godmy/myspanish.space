import { createColumn } from '$stylist/table/function/create/column';
export function createBotQuestionSchema() {
 return [
    createColumn<Record<string, unknown>>('order', { cell: 'number', header: '#', sortable: true }),
    createColumn<Record<string, unknown>>('key', { cell: 'text', header: 'Ключ', sortable: true }),
    createColumn<Record<string, unknown>>('location', { cell: 'text', header: 'Локация', sortable: true }),
    createColumn<Record<string, unknown>>('question', { cell: 'text', header: 'Вопрос', sortable: true }),
    createColumn<Record<string, unknown>>('options', { cell: 'number', header: 'Варианты', sortable: true }),
    createColumn<Record<string, unknown>>('correct', { cell: 'text', header: 'Верный ответ', sortable: true }),
    createColumn<Record<string, unknown>>('status', { cell: 'pill', header: 'Статус', sortable: true }),
];
}
