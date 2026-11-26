import type { SchoolLocale } from '$stylist/spanish/type/alias/school-locale';
import type { BoardRights } from '$lib/board/protocol';
export type BoardPageData = {
    locale: SchoolLocale;
    students: {
        id: string;
        name: string;
    }[];
    board: null | {
        id: string;
        studentName: string;
        rights: BoardRights;
        /** `sse` on the Node school server, `socket` for a Durable Object of the board. */
        transport: 'sse' | 'socket';
    };
};
