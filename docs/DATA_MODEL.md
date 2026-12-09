# IRON LOG v23 — Модель данных (аудит, этап 0)

## 1. Текущая Prisma-схема (`prisma/schema.prisma`, 6 моделей)

| Модель | Реально используется | Проблемы |
|---|---|---|
| `User` | да | `provider`+`providerId` **без unique** (поиск `findFirst` → гонка, дубли); `email` unique, но nullable и не подтверждён; нет роли/статуса/`lastLoginAt`; `profile`, `settings`, `nutrition` — три JSON-блоба с реальной предметной областью |
| `WorkoutLog` | да | `sessionKey` **глобально unique** → upsert по нему без проверки владельца (см. SECURITY S2); `programSlug` на деле хранит клиентский id пользовательской программы, дефолт `"upper-lower"` вводит в заблуждение; нет индекса `(userId, startedAt)` |
| `SetLog` | да | нет ссылки на упражнение, только `exerciseName` (строка); `setType` строкой; пересоздаётся целиком при каждом сохранении (новые id) |
| `Program`, `WorkoutTemplate`, `ExerciseTemplate` | **нет** (UI их не читает; `/api/programs` не вызывается) | мёртвые модели; `seed.ts` кладёт 2 программы-заглушки (`upper-lower`, `ppl-full-body`; muscle/equipment = «Уточняется»), не совпадающие с `CATALOG` (11 пресетов) |
| Миграции | **отсутствуют** | схема в БД неизвестна по истории; нужна «базовая» миграция от реальной БД (см. MIGRATION_PLAN §2) |

## 2. JSON-блобы на сервере

| Поле | Содержимое (по коду) | Размер/лимит |
|---|---|---|
| `User.profile` | `Profile`: `sex, age, height, weight, goal, level` | без валидации |
| `User.settings` | `Cfg`: `reps{goal:[lo,hi]}, sets, rest, step, safety, theme{preset,custom}, budget, meals, adj, game{base}, names[10], desk{cal,food}` — **здесь же накопленный XP (`game.base`)** | без валидации |
| `User.nutrition` | `Nut`: `foods[]` (свои продукты **и сохранённые «блюда»**), `diary{YYYY-MM-DD: Entry[]}`, `recent[]`, `body{date: BodyEntry}` (замеры), `favs[]` (**избранные упражнения по названию**) | 3 МБ, проверка после чтения всего тела |

Запись — всегда **целиком, last-write-wins**; при загрузке клиент мержит «локальное поверх серверного» по дням. Два устройства могут затирать друг друга.

## 3. Инвентаризация localStorage (5 ключей, версии схемы нет)

| Ключ | Формат | Синхронизируется с сервером? |
|---|---|---|
| `iron-log-v10` | `{programs: Prog[], activeId, session: Session\|null}` — **пользовательские программы, расписание (`cycle`, `start`, `q`, `ov`), журнал курса (`course.log/prev`, `lvl0`), активная тренировка** | **НЕТ** — только устройство |
| `iron-log-pending` | очередь неотправленных payload-ов `/api/workouts` | это и есть очередь (идемпотентна за счёт `sessionKey`) |
| `iron-log-profile` | `{profile, cfg}` | да (залогиненным, `PUT /api/me`) |
| `iron-log-nutri` | `Nut` | да (залогиненным) |
| `iron-log-tr` | кэш переводов `{en: ru}` | нет (кэш, переносить не нужно) |

Ключевой вывод: **программы, расписание, прогресс курса и активная тренировка существуют только в браузере.** Смена устройства/очистка данных сайта = потеря. При этом XP (`game.base`) синхронизируется, а журнал курса, из которого вычисляются 30-дневные блоки и `mergeCfg`, — нет. Это самый ценный объём данных для этапа миграции.

### Формы клиентских структур
- `Prog = {id, title, cycle: boolean[], start, days: {title, ex: Tpl[]}[], rot?, ov?: Record<date, number>, course?: {n, log: LogItem[], prev[], lvl0?}, q?, src?, level?, goal?}`
- `Tpl = {name, muscle, equipment, img?, img2?, ns?, sg?}` — упражнение **копируется в программу по значению** (имя/мышцы/инвентарь/картинки). `sg` — id суперсет-пары, `ns` — число подходов.
- `Session = {key, startedAt, progId, dayIdx, title, ex: Ex[], cur}`; `Ex = Tpl & {id, sets: {id, kg, reps, done}[]}`
- `LogItem = {date, idx, title, full, sets, of, xp, ex: [name, "kg×reps…"][]}`
- `Entry` (дневник) = `{id, meal, name, brand?, st?, fid?, g, cg?, k, p, f, c}` — **снимок КБЖУ на 100 г** уже есть; `fid` = `"название|бренд"` (составная строка как ключ).
- `BodyEntry = {w, fat, waist, chest, hips, arm, thigh}` по дате.

## 4. Статические данные в исходниках

| Источник | Объём | Классификация | Решение |
|---|---|---|---|
| `library.ts` | 101 запись (96 уникальных; 5 дублей по названию: «Сгибание рук на скамье Скотта», «Французский жим с гантелью», «Выпады назад», «Ягодичный мост», «Подъёмы на носки стоя»), 6 категорий | **контент** | в БД (`Exercise`, `ExerciseCategory`, `ExerciseEquipment`); дубли разобрать при импорте; подсказка `tip` → `techniqueTips`/`translation` |
| Подгруппы `SUBS` + `tagsOf` | 6 групп / 21 подгруппа; 21 упражнение попадает в >1 подгруппы | справочник (SUBS) + **вычисляемое** (`tagsOf` — regex по русскому тексту) | `SUBS` → `ExerciseCategory(parentId)`; результат `tagsOf` один раз материализуется в связку `ExerciseCategoryLink`; сама функция остаётся для импорта |
| `programs.ts` `CATALOG` | 11 пресетов, 37 дней, 200 ссылок; поля `about`, `who[]`, `tagline`, `minutes`, `cycle` | **контент** | `Program`/`ProgramDay`/`ProgramExercise` (+ `cycle` как данные программы); все 200 названий есть в библиотеке (проверено) |
| `programs.ts` `rx/adapt/forMe/isSafeMode` | — | **логика** | остаётся в TS (`entities/program/lib`) |
| `programs.ts` `SAFE` (замены осевых упражнений) | ~8 пар | правило-справочник | пока в коде, на `slug`-ключах; вынести в БД можно позже |
| `foods.ts` | 203 продукта (dry 43 / raw 59 / asis 101; с коэффициентом варки `y` — 42; с порцией `u` — 38; «по этикетке» `v` — 2), 16 категорий | **контент** | `Food`, `FoodCategory`; `st` → `stateKind`; `y`, `u`, `v` — отдельные колонки |
| `nutrition.ts` `DISHES` | 23 блюда (b: бюджет 1–3, kind bf/main/snack) | **контент** (идеи блюд); те же 23 дублируются в `foods.ts` как «Готовые блюда» | единый источник: `Food` + флаги `isMenuIdea`, `budgetTier`, `mealKind` |
| `nutrition.ts` `targets/portion/SLOTS` | — | **логика** | остаётся в TS, тесты |
| `media.ts` | 16 соответствий имя → 2 кадра (`public/exercises`, free-exercise-db, Unlicense) | контент-связь | `ExerciseMedia`; файлы → объектное хранилище |
| `personal.ts` `LEVEL_NAMES/LEVEL_COLORS/MAX_LVL` | 10 уровней | справочник | `LevelDefinition` (имена по умолчанию, цвета); пользовательские имена остаются в `UserSettings` |
| `game.ts` | формулы XP/уровней | **логика** | остаётся в TS |
| `theme.ts` `PALETTES` | 7 палитр | конфиг | остаётся в коде (или `AppSettings`, не в приоритете) |
| `prisma/seed.ts` | 2 заглушки | устарел | заменяется новым идемпотентным seed |
| `/api/exercises` (RepDB) | 708 упражнений, **в репозитории нет**, тянется на лету | внешний каталог с лицензией/атрибуцией | см. решение D7 |

Данные, которые в ТЗ предполагаются, но в v23 **отсутствуют как сущности**: достижения (`AchievementDefinition`, `UserAchievement` — есть только XP/уровни/курс), подписки (`subscription`), перевод-модели (локализация сейчас — таблица `exerciseNameRu` на 44 пары названий и 27 мышц в `/api/exercises` + онлайн-перевод), рецепты со структурой (см. ниже).

## 5. Соответствие v23 → целевая модель

| v23 | Целевые таблицы | Потери / риски |
|---|---|---|
| `User` + JSON `profile` | `User`, `OAuthAccount`, `Session`, `UserProfile` | `User.provider/providerId` → `OAuthAccount`; email Яндекса не считать подтверждённым без явного признака |
| JSON `settings` | `UserSettings` (колонки для известных, JSONB для `theme`, `desk`, `names`) + XP-леджер | `game.base` — накопленная сумма без истории; восстановить события можно только из `WorkoutLog` + `course.log` (локально!) → стартовый «opening balance»-событие |
| localStorage `programs` | `UserProgram`, `UserProgramDay`, `UserProgramExercise` + `scheduleState` (JSONB: `cycle,start,q,ov`) + курс | см. решения D3/D4 |
| `Prog.src` (id пресета) | `UserProgram.sourceProgramId` (+ версия/снимок) | у пользовательских копий уже снимок по значению — это совместимо с требованием «правки админа не меняют планы пользователей» |
| `WorkoutLog`/`SetLog` | `WorkoutLog(userId+sessionKey unique)`, `SetLog(+exerciseId?, exerciseNameSnapshot)` | сопоставление `exerciseName` → `exerciseId`: точное совпадение по названию, остальное остаётся `NULL` + снимок (история не портится) |
| JSON `nutrition.diary` | `MealEntry` (+ снимки КБЖУ на 100 г, `date` как DATE) | `fid` — составной строковый ключ; для встроенных продуктов нужен маппинг `"имя|бренд"` → `Food.id` (все 203 id уникальны, проверено) |
| JSON `nutrition.foods` | `UserFood` | «блюда» (`id` с `r-`) — это просто `Food` с агрегированным КБЖУ на 100 г **без списка ингредиентов** |
| рецепты | `Recipe`/`RecipeIngredient` | **структура ингредиентов в v23 не сохраняется** → для старых блюд восстановить нельзя; новые рецепты — новая функциональность |
| JSON `nutrition.body` | `BodyMeasurement` | прямое соответствие |
| JSON `nutrition.favs` | `UserFavoriteExercise(userId, exerciseId)` | хранятся по названию → маппинг как у `SetLog` |
| JSON `nutrition.recent` | можно не мигрировать (производное) или `UserFoodRecent` | низкий приоритет |
