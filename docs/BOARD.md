# Доска урока

Совместная доска преподавателя и ученика: `/board` открывает доску ученика (родитель видит доску ребёнка), `/board/<studentId>` — выбор ученика для преподавателя. Сейчас доска работает только на локальном Node-сервере школы. На Cloudflare preview `/api/board/*` отвечает 503, пока доска не переедет в Durable Object.

## Как устроено сейчас

```text
браузер                                   Node-процесс школы
BoardClient ── ContractBoardTransport ──▶ /api/board/<id>          GET: SSE, POST: сообщение
  (src/lib/board)  └ createSseTransport     └ boardSession: пользователь + BoardGrant
                                              └ BoardHub (TaskProcessor, блокировка board:<id>)
                                                  └ BoardRoom ×N (права, аренда, презентация)
                                                  └ BoardStore = FileBoardStore
картинки ── POST/GET /api/board/<id>/images ──▶ BoardHub.saveImage/readImage → BoardStore
```

| Файл | Что делает | Node API |
| --- | --- | --- |
| `src/lib/board/protocol.ts` | Сообщения сервера и клиента, права, статус | нет |
| `src/lib/board/interface/contract/board-transport` | Контракт транспорта | нет |
| `src/lib/board/function/create/sse-transport` | SSE + POST (сейчас) | нет |
| `src/lib/board/function/create/socket-transport` | WebSocket с переподключением (для DO) | нет |
| `src/lib/board/board-client.svelte.ts` | Состояние доски в браузере | нет |
| `src/lib/server/board/access.ts` | Роли access-control, `BoardGrant`, проверка изменения | нет |
| `src/lib/server/board/room.ts` | `BoardRoom`: одна доска, права, аренда object-registry | нет |
| `src/lib/server/board/hub.ts` | `BoardHub`: комнаты процесса, блокировка, отложенное сохранение | нет |
| `src/lib/server/board/store.ts` | `BoardStore` и `MemoryBoardStore` | нет |
| `src/lib/server/board/images.ts` | Допустимые картинки (без SVG), имена, 8 МБ | нет |
| `src/lib/server/board/file-store.ts` | Файлы `<SCHOOL_DATA_DIR>/boards` (атомарная запись) | да |
| `src/lib/server/board/runtime.ts` | Сессия школы, синглтон хаба, HTTP-ошибки | через школу |

Правила:

- Сервер проверяет каждое изменение. Клиентские `readonly` и `allowedTools` только упрощают интерфейс.
- Закреплённые объекты и смена закрепления требуют права `pin`; показ вида всем требует `present`.
- Изменивший объект арендует `board:<id>/item:<objectId>` на 3 с. Второй участник в это время получает `reject` с откатом.
- `BoardGrant` (`userId` + назначения ролей) сериализуем. Права перечитываются при каждом POST: отвязанный преподаватель сразу теряет доску (404 и закрытие потока), изменённая роль приходит событием `rights`.
- Комната загружается из хранилища при первом участнике и сохраняется не чаще раза в секунду. Когда уходит последний участник, она сохраняется и выгружается.
- Движение видно вживую. `SharedCanvas` вызывает `onLiveUpdate` при перетаскивании и изменении размера, клиент отправляет положения не чаще раза в 80 мс как `change` с `live: true`. Сервер применяет их как обычные изменения: проверяет права, берёт аренду, рассылает и сохраняет. Отказ на `live` молчаливый, громкий `reject` получает финальный шаг. Если объект вернули на место, холст всё равно отправляет последнее положение, чтобы у других не осталось промежуточного.
- Протокол одинаков для всех транспортов. Отказ сообщения целиком приходит событием `error`: 409 — переподключиться, 0 — нет сети.

## Перенос на Cloudflare

Готово заранее: `BoardRoom`, `access.ts`, `images.ts`, `store.ts`, протокол и оба транспорта не используют Node API. Страница выбирает транспорт по `board.transport` (`'sse' | 'socket'`) из `+page.server.ts`.

### Что сделать

1. **Отдельный Worker для Durable Object.** `adapter-cloudflare` не экспортирует классы DO из сборки SvelteKit. Нужен небольшой Worker (например, `myspanish-board`) с классом `BoardObject`. Сайт подключает его через `durable_objects.bindings` с `script_name`. Класс объявить в `migrations` как `new_sqlite_classes`.
2. **`BoardObject`** — один экземпляр на доску (`idFromName(boardId)`), внутри один `BoardRoom`:
   - `fetch` с `Upgrade: websocket` принимает сокет. Участник и `BoardGrant` приходят от сайта во внутреннем заголовке: DO не доступен снаружи напрямую.
   - `send` комнаты — это `ws.send(JSON.stringify(event))`, `end` — `ws.close(4403)`.
   - Сообщение сокета передаётся в `room.receive(userId, message)` без grant: права из подключения. Ошибку `BoardError` отправить событием `{type:'error', status, message}`.
   - Вызовы держать в цепочке промисов, как блокировку хаба. `TaskProcessor` в DO не нужен.
   - Сначала без hibernation: при пробуждении комнату надо восстанавливать из `ctx.getWebSockets()` и `serializeAttachment`, а у `BoardRoom` пока нет метода восстановления участника.
3. **`DurableBoardStore implements BoardStore`** на SQLite DO: таблица `objects(id TEXT PRIMARY KEY, json TEXT)`, одна строка на объект. KV-API DO ограничивает значение 128 КиБ, а доска бывает больше. Сохранять можно сразу в `onChange` (запись синхронна) или через `alarm` для пачки.
4. **Картинки в R2:** ключ `boards/<boardId>/<name>`. Методы `putImage/getImage` — второй реализацией `BoardStore` для картинок или общей с SQLite. Отдача остаётся в маршруте сайта с проверкой `boardRights`.
5. **Маршрут `GET /api/board/<id>/socket`** на сайте:
   - Проверяет сессию, считает `boardGrant` по школьной базе (D1).
   - Отклоняет без прав (404).
   - Иначе пересылает запрос в `env.BOARDS.get(...)` с заголовком участника.

   Проверить, что SvelteKit на Cloudflare отдаёт ответ 101 со `webSocket` без изменений. Если нет, принимать upgrade в отдельном Worker перед сайтом.
6. **Обновление прав для WebSocket:** сообщения идут мимо сайта. Когда школа меняет `teacher_students` или `guardians`, она вызывает у DO доски `refresh(userId)`. DO закрывает сокеты пользователя с кодом 4403, клиент переподключается и получает новый grant. Без этого права обновятся только при переподключении.
7. `+page.server.ts` возвращает `transport: 'socket'`, когда есть привязка `BOARDS`, а `boardSession` перестаёт отвечать 503 в preview.

Коды закрытия сокета: 4401, 4403, 4404. `createSocketTransport` не переподключается после них и показывает «нет связи» с ошибкой `status = code − 4000`. Остальные закрытия ведут к переподключению с паузой от 1 до 10 с.

### Только Дмитрий

Конфигурация wrangler (DO-привязка, миграция класса, R2 bucket), деплой Worker доски и сайта, проверка на preview.

## Пока не сделано

- Ссылки «Доска урока» в кабинетах. Навигация кабинета — библиотечный `school/component/template/school-workspace` (`state.svelte.ts`, списки `links`); на время работы над доской `stylist-svelte` был арендован другой сессией.
- Живое рисование пером: штрих приходит другим после отпускания (движение и изменение размера уже идут вживую).
- Восстановление `BoardRoom` после hibernation DO (см. п. 2).

## Проверка

```powershell
node --experimental-strip-types --test tests/board.test.ts
yarn check
node scripts/architecture/check.mjs
```
