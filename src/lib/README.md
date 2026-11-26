# Архитектура src/lib и src/routes

Разбор и первая декомпозиция: 25.11.2026. Правила: [stylist-svelte/AGENTS.md](../../../../stylist-svelte/AGENTS.md), ADR-003–005, ADR-008–013. Это документация исходников сайта, а не реестр задач или подтверждение публикации.

## Принятое разделение

У сущности адрес `<domain>/<cluster>/<joint>/<family>`. Atomic design применяется к `component`, а типы, данные, контракты и функции имеют собственные кластеры. Секция с заголовком, сеткой и CTA — organism; отдельная карточка — molecule; самостоятельный элемент — atom; оболочка со snippets — template; окончательная композиция — page. Размер файла сам по себе уровень не определяет.

```text
src/lib/
  analytics/function/{async-post,capture}/<family>/index.ts
  localization/{const/value,function/resolve}/<family>/index.ts
  landing/
    component/{molecule,organism}/<family>/{index.svelte,state.svelte.ts,index.story.ts}
    interface/{slot,recipe}/<family>/index.ts
    data/json/<family>/index.json
    const/value/<family>/index.ts
    function/create/<family>/index.ts
    type/{alias,object}/<family>/index.ts
  bots/
    component/{molecule,organism,template,page}/<family>/...
    interface/{slot,recipe}/<family>/index.ts
    type/object/<family>/index.ts
    function/create/<family>/index.ts
    data/json/bot-admin-demo/index.json
  board/
    component/page/lesson-board/...
    interface/{slot,recipe}/lesson-board/index.ts
    type/object/board-page-data/index.ts
    const/{array,map}/<family>/index.ts
    board-client.svelte.ts           # существующий transport; граница ниже
    protocol.ts                      # существующие типы wire protocol; граница ниже
  school/
    component/atom/local-bot-link/...
    component/template/school-shell/...
    interface/{slot,recipe}/<family>/index.ts
  server/                            # только сервер SvelteKit; разбор ниже
```

`$lib` указывает на исходники приложения. Импорты идут прямо в семью; ручных barrel/re-export файлов нет. Общие сущности импортируются через `$stylist/<domain>/...`. Не добавляем локальный `$stylist`: он уже занят внешней библиотекой.

`interface/slot` описывает поверхность данных; `interface/recipe` собирает её через `ComputeIntersectAll`. Состояние с процессами, callbacks и эффектами находится в соседнем `state.svelte.ts`; наружу возвращаются getters, поэтому значения не теряют реактивность. DOM-высота доски также находится в состоянии. В компонентах остаются props, простые derived и markup. JSON содержит прежний контент лендингов, а не подтверждённые сведения о действующей школе.

## Что реализовано

- 30 старых секций перенесены из `components` в `landing/component/organism`. На момент разбора ни одна не импортировалась действующими маршрутами. Секции сохранены для осмысленного использования/редакционного разбора; к действующим маршрутам не подключены. Старые redirect-маршруты удалены 26.11.2026.
- Три FAQ используют одну `landing/component/molecule/landing-faq-item`; openId и переключение остаются у каждой секции. Не создан второй общий библиотечный accordion.
- `/admin` стал тонким адаптером к `bots/component/page/bot-admin`. Страница собирает `bot-admin-frame` (template), `bot-history-filters` и `bot-history-panel` (organisms), `bot-metric` (molecule). Таблицы и вкладки остаются библиотечными.
- `/board/[[student]]` стал адаптером к `board/component/page/lesson-board`. Подключение, презентация и следование вынесены в состояние. SharedCanvas остаётся библиотечным.
- Корневой layout использует `school/component/template/school-shell`; локальная ссылка на админку — `school/component/atom/local-bot-link`. Глобальный school.css подключается в layout.
- `analytics.ts`, `links.ts`, `locale.ts` разделены на отдельные семьи; потребители обновлены, включая hooks и `/lang`.
- Клиентские FAQ и отзывы получают DTO из `landing/type/object`, а не из `$lib/server/db`. Контракты новой админки и доски также не импортируют серверные модули.
- У перенесённых и новых компонентов есть recipe и story. Stories локальные: генератор manifest stylist-svelte их автоматически не публикует.

## Что переиспользуется из библиотеки

Следующие реализации существуют в исходниках библиотеки. Первые пять групп уже используются рассматриваемыми экранами; остальные — кандидаты для будущего обновления старых лендингов, а не выполненные замены.

| Задача | Логический адрес | Решение |
| --- | --- | --- |
| Общий школьный экран | `spanish/component/page/school-view` | Уже используется `/` и catch-all. Не копировать в src/lib |
| Тема и CSS-переменные | `theme/component/atom/theme-provider`, `theme/class/manager/theme-css`, `theme/const/record/scheme-spanish` | Уже используются оболочкой |
| Таблицы истории | `table/component/organism/data-table`, `table/function/create/column` | Уже используются; список столбцов и ссылки `/admin` остаются локальными |
| Вкладки и статусные метки | `dialog/component/molecule/tabs`, `dialog/component/atom/{tab,tab-list,tab-panel,tab-panels}`, `typography/component/atom/badge` | Уже используются админкой |
| Редактор доски | `canvas/component/organism/shared-canvas`, `canvas/class/manager/canvas` | Уже используется; транспорт и школьные права остаются локальными |
| Иконки, язык, меню школы | `svg/component/atom/icon`, `localization/component/atom/locale-provider`, `spanish/component/organism/school-app-menu` | Переиспользовать существующие реализации |
| Раскрывающиеся блоки | `dialog/component/molecule/{accordion,accordion-group}` | Общая механика уже есть. Локальный FAQ — оформление старого лендинга; его можно пересобрать на общем контракте отдельно |
| Заголовок, hero, этапы | `layout/component/molecule/section-heading`, `layout/component/organism/{hero-section,steps-section}` | Перед адаптацией старых секций сравнить props, стили и содержание |
| Оболочка и страницы списка | `layout/component/template/page-shell`, `pager/component/organism/pagination` | Кандидаты для общего layout/пагинации; текущий URL фильтров остаётся на сайте |

Физический владелец `spanish` — `stylist-svelte/modules/business/spanish`, задан в `modules.json`. Это private-домен, не обещание публичного npm-экспорта. Общую механику следует добавлять в существующие `dialog`, `layout`, `form`, `table`, `canvas`, а не в новый домен «общие компоненты».

### Что могло бы уйти в библиотеку

Нового целого компонента, который нужно перенести сейчас, по фактическим потребителям не обнаружено. Возможные выделения после появления независимого сценария: визуальная карточка отзыва, карточка преимущества, рейтинг, транспорт совместного редактирования. Для каждого сначала проверить существующий домен, убрать названия школы, endpoint, трекинг и фиксированные тексты, определить recipe/slots/behavior, state и story. Транспорт нельзя переносить в `canvas` вместе с `/api/board`, EventSource-сессией школы и правами teacher/student/parent. Признак переиспользования — независимый контракт и действующий потребитель, а не одинаковое слово в имени.

### Что точно остаётся на сайте

Тексты, цены, контакты и Telegram deep-links старых лендингов; cookie `lang`; события `/api/events`; список ботов и их SQL-проекции; маршрутная пагинация `/admin`; подключение к `/api/board`; назначение школьных ролей; сборка DTO из БД; auth/KV, D1/SQLite, файловый архив, preview adapter, upload и download authorization. Клиентский readonly и роль в props не заменяют серверную проверку.

## Разбор src/routes

Актуальная карта после очистки 26.11.2026 — [src/routes/README.md](../routes/README.md). Старые redirect-страницы `/landing`, `/kids`, `/groups`, `/travel`, `/quiz` удалены; `/auth/login` сохранён только как HTTP-перенаправление (`+server.ts`). Результаты проверки от 25.11 ниже описывают прежнее состояние.

Пути SvelteKit не подчиняются морфологической глубине: их имена и положение определяют URL, load/actions и server-only границу. Переносить `+page.server.ts` в `component/page` нельзя. UI вынесен в lib там, где маршрут действительно содержал экран; короткий адаптер или redirect не требует отдельного атома.

| Файл относительно src/routes | Роль и размещение |
| --- | --- |
| `+layout.server.ts` | Передача безопасных locale/viewer/settings в layout |
| `+layout.svelte` | Layout-адаптер: school-shell; CSS сайта остаётся подключён здесь |
| `+page.server.ts` | load/actions → server/school/pages; остаётся в routes |
| `+page.svelte` | Тонкий адаптер к библиотечному spanish/component/page/school-view |
| `[...schoolPath]/+page.server.ts` | load/actions → server/school/pages; остаётся в routes |
| `[...schoolPath]/+page.svelte` | Тонкий адаптер к библиотечному spanish/component/page/school-view |
| `admin/+page.server.ts` | Загрузка истории и вопросов; server-only, SQL не уходит в библиотеку |
| `admin/+page.svelte` | Тонкий адаптер к локальному bots/component/page/bot-admin |
| `api/board/[board]/+server.ts` | SSE, изменения/изображения доски; серверные права и валидация |
| `api/board/[board]/images/+server.ts` | SSE, изменения/изображения доски; серверные права и валидация |
| `api/board/[board]/images/[name]/+server.ts` | SSE, изменения/изображения доски; серверные права и валидация |
| `api/events/+server.ts` | Валидация и запись аналитики сайта |
| `api/leads/+server.ts` | HTTP-адаптер создания заявки через schoolBackend |
| `api/school/[...path]/+server.ts` | HTTP-адаптер школьного backend |
| `auth/login/+server.ts` | Служебное HTTP-перенаправление на /login; отдельной страницы нет |
| `auth/logout/+server.ts` | Авторизация, cookie и отзыв сессии; остаётся на сервере |
| `auth/telegram/callback/+server.ts` | Авторизация, cookie и отзыв сессии; остаётся на сервере |
| `board/[[student]]/+page.server.ts` | Сессия, выбор ученика и права доски; server-only |
| `board/[[student]]/+page.svelte` | Тонкий адаптер к локальному board/component/page/lesson-board |
| `lang/+server.ts` | Cookie языка и безопасный redirect; использует localization |

## Перенос прежних компонентов

Все назначения ниже — локальные организмы `src/lib/landing/component/organism/<family>/index.svelte`. Подпапки kids/groups/travel заменены уточнением family; дополнительного уровня после family нет. Разделение разметки на отдельные элементы продолжается только там, где у элемента есть собственный контракт; каждый div компонентом не становится.

| Прежний файл в src/lib/components | Новая family |
| --- | --- |
| `Author.svelte` | `author` |
| `Benefits.svelte` | `benefits` |
| `ContactForm.svelte` | `contact-form` |
| `Faq.svelte` | `faq` |
| `Footer.svelte` | `footer` |
| `ForWhom.svelte` | `for-whom` |
| `FreeMaterials.svelte` | `free-materials` |
| `Header.svelte` | `header` |
| `Hero.svelte` | `hero` |
| `Pricing.svelte` | `pricing` |
| `Program.svelte` | `program` |
| `Testimonials.svelte` | `testimonials` |
| `WhatAwaits.svelte` | `what-awaits` |
| `groups/GroupsFaq.svelte` | `groups-faq` |
| `groups/GroupsFormat.svelte` | `groups-format` |
| `groups/GroupsForWhom.svelte` | `groups-for-whom` |
| `groups/GroupsHero.svelte` | `groups-hero` |
| `groups/GroupsPricing.svelte` | `groups-pricing` |
| `groups/GroupsPrograms.svelte` | `groups-programs` |
| `groups/GroupsSchedule.svelte` | `groups-schedule` |
| `groups/GroupsTestimonials.svelte` | `groups-testimonials` |
| `kids/KidsFaq.svelte` | `kids-faq` |
| `kids/KidsFormat.svelte` | `kids-format` |
| `kids/KidsForWhom.svelte` | `kids-for-whom` |
| `kids/KidsHero.svelte` | `kids-hero` |
| `kids/KidsPricing.svelte` | `kids-pricing` |
| `kids/KidsPrograms.svelte` | `kids-programs` |
| `kids/KidsResults.svelte` | `kids-results` |
| `kids/KidsTestimonials.svelte` | `kids-testimonials` |
| `travel/TravelHero.svelte` | `travel-hero` |

## Разбор оставшегося server-кода

Atomic design к серверным классам и функциям неприменим. `src/lib/server` сохраняет защиту SvelteKit. Его можно далее организовать как `server/<domain>/<cluster>/<joint>/<family>`, но это отдельная декомпозиция с обновлением Node-тестов, CLI и Cloudflare-потребителей. Здесь такие переносы **не выполнены**: структура server ещё не соответствует правилу «одна сущность на файл». Это явная граница текущей UI-декомпозиции, а не утверждение полного соответствия всего src/lib всем ADR.

| Существующий файл в src/lib | Смысл / последующее размещение на сайте |
| --- | --- |
| `server/analytics.ts` | analytics: event DTO → type/object, тип события → type/alias; trackEvent → function/async-post; hashIp → function/transform; getClientIp → function/resolve. D1 остаётся server-only. |
| `server/auth.ts` | auth: const/value для cookie/TTL, type/alias для роли, interface/contract для env, type/object для claims, class для ошибки, function для подписи/проверки/сессий. Не смешивать с UI атомами. |
| `server/board/access.ts` | board: роли/permissions, пути объектов и проверка членства → const/type/function; библиотечный access-control уже используется. |
| `server/board/hub.ts` | board: совместная сессия, сохранение, leases и изображения → class/manager с отдельными типами/константами; сетевые права остаются на сервере. |
| `server/board/runtime.ts` | board: подключение сессии и перевод HTTP-ошибок → function/async-get и function/transform. |
| `server/bot-history-database.ts` | bots: контракт HistoryDatabase и проверка local request → interface/contract и function/check; не переносить Node/D1 adapters в браузер. |
| `server/bot-history-local.ts` | bots: приватный readonly SQLite snapshot → class/adapter либо function/create + отдельные DTO; доступ только локальному серверу. |
| `server/bot-history.ts` | bots: каталог ботов/SQL-проекции, filters, loadBotHistory → const/type/function; остаётся локальная бизнес-логика. |
| `server/db.ts` | landing: старые Lead/Testimonial/FaqItem/SiteSettings и D1-запросы. Действующего импорта модуля в src не найдено; удаление старого persistence не входит в перенос UI. Клиентские DTO уже отделены. |
| `server/school/archive.ts` | school archive: импорт и просмотр архива, labels и преобразования. Разделить на семейства function и const, сохранив файловые права и транзакции. |
| `server/school/backend.ts` | school: выбор локального/preview backend → function/create; это сборка приложения, не библиотечный UI. |
| `server/school/database.ts` | school: SchoolDatabase → class/adapter, openSchoolDatabase → function/create; node:sqlite и файловые пути остаются server-only. |
| `server/school/importer.ts` | school import: parseCsv → function/transform, previewImport/applyImport → function/async; права, хеши и пути остаются на сайте. |
| `server/school/local-download.ts` | school: локальная выдача файла с проверкой доступа/Range → function/async-get. |
| `server/school/pages.ts` | school: schoolPage и schoolAction → отдельные function/async-get и function/async-post; маршруты оставляют load/actions. |
| `server/school/preview-client.ts` | school: previewClient → function/create, unwrapPreview → function/resolve; отдельные семьи, единый контракт ответа. |
| `server/school/return-to-file.ts` | school: fileReturnPath → function/check или resolve; ограничение возврата на файл остаётся в приложении. |
| `server/school/runtime.ts` | school: getSchool → function/create; singleton жизненного цикла приложения, не browser state. |
| `server/school/seed.ts` | school: seedSchool → function/script; демоматериал уже берётся из spanish/data, локальные аккаунты/права не уносятся в библиотеку. |
| `server/school/service.ts` | school: SchoolService (1360 строк на начало разбора) → class/facade; последующее разделение по auth, course, access, homework, material, lead и archive при сохранении транзакционных границ. Это не organism. |
| `server/school/store.ts` | school: SchoolFiles и SchoolStore → отдельные interface/contract; реализации Node/preview сохраняются на сервере. |
| `server/school/types.ts` | school: Role/Row/User/Exercise/Block → type/alias и type/object; SchoolError → class. Один файл сейчас экспортирует несколько сущностей. |
| `server/school/view-model.ts` | school: buildSchoolView → function/transform; выдаёт безопасный DTO для библиотечного school-view. |

`board/protocol.ts` тоже остаётся прежним составным модулем: BoardParticipant → type/object, BoardPresentation/BoardClientMessage/BoardServerEvent → type/alias. `board/board-client.svelte.ts` — класс с runes и школьным SSE transport. Его нельзя механически переименовать в обычный class/.../index.ts: Svelte компилирует runes в `.svelte.ts`. До выбора разрешённой формы класса/адаптера эта точка оставлена явно, без ложного помещения класса в function-кластер.

## Проверка и дальнейшее использование

Из каталога сайта:

```powershell
yarn check
node scripts/architecture/check.mjs
node --experimental-strip-types --test tests/school.test.ts tests/archive.test.ts tests/cloud-preview.test.ts tests/file-return.test.ts tests/board.test.ts tests/bot-history.test.ts tests/bot-history-local.test.ts
```

Локальная архитектурная проверка проверяет морфологические browser-домены, разрешение `$lib` импортов, отсутствие импорта server-кода, recipe/story, синтаксис и количество экспортируемых сущностей. Она **не** подменяет SAMO, графовый анализ, UI-проверки и проверку безопасности backend. Два прежних board transport/protocol файла и server из её области исключены явно.

`samo check` применим к новым файлам, но правило ERROR/012 в текущем анализаторе распознаёт соседнее состояние по `$stylist`/`stylist-svelte`, а локальный `$lib` не учитывает. Фактические абсолютные импорты соседнего state сохранены по ADR-002; эти сообщения не скрываются переносом в function/state с единственным потребителем. Прочитано условие в `stylist-samo-analyze/src/lib/auditor/class/strategy/component-rules/index.ts`.

Для этой итерации не требуются `stylist:index` или `stylist:manifest`: библиотечных сущностей/адресов не добавлено. Экспорты и manifest библиотеки не менялись; локальные импорты идут прямо в файлы. Сборка dist, публикация и деплой не выполнялись. Если позднее добавлять библиотечную семью, нужны story, проверка потребителей и генерация Дмитрием. Старые claims лендингов требуют отдельной редакционной проверки перед включением в публичную композицию.


## Результаты проверки этой итерации

- `yarn check`: 0 errors, 0 warnings.
- `node scripts/architecture/check.mjs`: 192 файла browser-доменов, ошибок нет.
- Приведённый выше набор Node-тестов: 43 passed, 0 failed; включает школу, архив, preview, возврат к файлу, права доски и историю ботов.
- Браузерная проверка на уже запущенном localhost:5176: `/`, `/admin`, `/board` (переход на login без сессии), прежние redirects `/landing`, `/kids`, `/groups`, `/travel`, `/quiz`; переключение вкладок админки; раскрытие/закрытие FAQ, программы, вкладок расписания, валидация и успешный submit прежней lead form с подменой HTTP-ответа.
- Доска проверена отдельно с изолированным fake SSE transport: snapshot, online, включение/выключение презентации и закрытие соединения при unmount. Это не проверка production-соединения.
- SAMO: выборочная проверка панели истории, фабрики столбцов, молекулы FAQ и parseLocale — `No findings`. Проверка компонентов с соседним состоянием выдаёт описанное выше ERROR/012 из-за `$lib`; полный SAMO-аудит не запускался.
- `git diff --check`: без ошибок whitespace. Ранее существовавшие незакоммиченные изменения сохранены; commit не создан.
