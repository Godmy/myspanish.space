import { SCHOOL_LOCALE_NAME } from '$stylist/spanish/const/record/school-locale-name';
import type { SchoolLocale } from '$stylist/spanish/type/alias/school-locale';
export function parseLocale(value: string | null | undefined): SchoolLocale {
    return value && Object.hasOwn(SCHOOL_LOCALE_NAME, value) ? (value as SchoolLocale) : 'ru';
}
