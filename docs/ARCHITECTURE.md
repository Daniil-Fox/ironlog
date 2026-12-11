# IRON LOG v23 — Архитектура (аудит, этап 0)

Статус: **текущее состояние + целевая раскладка**. Код на этом этапе не менялся.

## 1. Что реально лежит в проекте

| Показатель | Значение |
|---|---|
| Файлов в архиве | 92 (из них 34 JPG-кадра упражнений) |
| TS/TSX | ~2 600 строк (без CSS), `globals.css` 437 строк |
| `app/page.tsx` | 780 строк / 70 КБ, один `"use client"`-компонент `HomePage` |
| Состояние в `HomePage` | 45 `useState` и 12 `useEffect` в файле (включая 5 inline-компонентов) |
| Тестов, lint-конфига, CI, миграций Prisma | **нет** (папки `prisma/migrations` в архиве нет) |
| `package-lock.json` | в архиве нет |
| Next / React / Prisma (фактически установлены) | 15.5.29 / 19.3.1 / 6.19.3 |

Всё приложение — одна клиентская страница с табами (`today | prog | lib | food | body | hist | me`) и ~20 шторками (`Sheet`) внутри одного компонента. Server Components не используются, кроме `layout.tsx`. Роутов-страниц нет, только `/` и API.

## 2. Карта модулей (`app/`)

| Файл | Строк | Что внутри | Тип |
|---|---|---|---|
| `page.tsx` | 780 | оркестратор: календарь/очередь тренировок (`planOv`, `cyc`, `ahead`), сессия тренировки, суперсеты в UI, курс на 30 тренировок, XP, история, профиль, онбординг, все шторки, 6 inline-компонентов (`Pic`, `Who`, `SwipeRow`, `Stepper`, `Library`) | UI + бизнес-логика + сеть + persistence вперемешку |
| `Food.tsx` | 303 | дневник питания, пикер продуктов, свои продукты, «рецепт» (`calcRecipe`), меню-идеи | UI + логика |
| `Plans.tsx` | 67 | карточки и детали программ | UI |
| `Profile.tsx` | 106 | формы профиля, настроек, темы, названий уровней | UI |
| `Body.tsx` | 130 | **замеры тела и графики силовых показателей** (в ТЗ назван «визуализацией тела» — это не так, SVG-фигуры тела нет) | UI + расчёт 1ПМ (Эпли) |
| `Sheet.tsx`, `InfoBtn.tsx` | 20 / 7 | общие UI-примитивы | UI |
| `useNutri.ts` | 37 | состояние `nut` + localStorage + синхронизация с `/api/nutrition` | состояние/сеть |
| `personal.ts` | 81 | типы `Profile`/`Cfg`, дефолты, названия уровней, `startKg`, `suggest` (двойная прогрессия), `isCompound` | логика + константы |
| `game.ts` | 32 | XP, уровни, `mergeCfg` (перестройка после курса) | логика |
| `nutrition.ts` | 54 | `targets` (Миффлин — Сан-Жеор), `portion`, `SLOTS`, **23 блюда `DISHES`** | логика + данные |
| `superset.ts` | 20 | `fixSg`, `ssClass`, `partnerIdx` | логика |
| `groups.ts` | 51 | `SUBS` и `tagsOf` (подгруппы мышц по regex от русского текста) | данные + логика |
| `theme.ts` | 34 | палитры, производные цвета | данные + логика |
| `library.ts` | 109 | **101 упражнение** (96 уникальных названий) | данные |
| `programs.ts` | 124 | **11 пресетов / 37 дней / 200 ссылок на упражнения** + `rx`, `adapt`, `forMe`, `SAFE` | данные + логика |
| `foods.ts` | 128 | **203 продукта**, 16 категорий (включая 23 «готовых блюда» из `DISHES`) | данные |
| `media.ts` | 67 | 16 упражнений → локальные кадры `public/exercises` | данные |

## 3. Граф зависимостей

Проверено чтением импортов (автоматическая проверка циклов — `madge` — в этапе 1):

```
page ─┬─ library, media, personal, programs, Plans, game, nutrition,
      │  Profile, Body, theme, Food, Sheet, InfoBtn, superset, groups, useNutri
programs → library, personal, game        game → personal        personal → theme
foods → nutrition                          nutrition → personal (только типы)
Food → personal, nutrition, foods, useNutri(типы), Sheet
Plans → Sheet, InfoBtn, media, personal, game, programs
Body, useNutri → Sheet / foods (типы)
```

Циклов нет. Но данные (`library`, `programs`, `foods`) импортируются прямо в runtime-код клиента, а `programs.ts` зависит от `game.ts` и `personal.ts` — каталог и логика не разделены.

## 4. API (11 маршрутов)

| Маршрут | Метод | Авторизация | Назначение | Используется UI |
|---|---|---|---|---|
| `/api/auth/yandex` | GET | — | редирект на OAuth, state-cookie | да |
| `/api/auth/yandex/callback` | GET | — | обмен кода, upsert User, cookie сессии | да |
| `/api/auth/logout` | POST | — | удаляет cookie | да |
| `/api/me` | GET / PUT | GET: опц., PUT: сессия | профиль + настройки (JSON) | да |
| `/api/workouts` | GET / POST | **нет** (см. SECURITY_AUDIT) | история (50 последних) / upsert тренировки по `sessionKey` | да |
| `/api/nutrition` | GET / PUT | GET: опц., PUT: сессия | весь JSON питания | да |
| `/api/exercises` | GET | нет | серверный прокси каталога RepDB (708) + локализация | да |
| `/api/translate` | POST | нет | перевод описаний (Yandex Translate / MyMemory) | да |
| `/api/programs` | GET | нет | программы из БД | **нет — мёртвый код** |
| `/api/health` | GET | нет | `{status:ok}` без проверки БД | нет |

Формат ответа/ошибок единого нет; бизнес-логика прямо в `route.ts`; Prisma вызывается из роутов; валидации Zod нет (ручные проверки только в `/api/workouts`).

## 5. Где живёт состояние

| Слой | Что |
|---|---|
| React `useState` | всё UI + программы, сессия, история, профиль, настройки, питание |
| localStorage | 5 ключей (см. DATA_MODEL §3), без версии схемы |
| Сервер (БД) | `User.profile/settings/nutrition` (JSON), `WorkoutLog/SetLog`; **программы пользователя, курс, расписание, активная тренировка на сервер не попадают** |
| Сеть | `fetch` напрямую из компонентов, без клиента/кэша; офлайн-очередь только для завершённых тренировок (`iron-log-pending`) |

## 6. Целевая раскладка (FSD) для **реального** кода

Слои из ТЗ сохраняются; ниже — куда уедет каждый существующий кусок. Это карта переноса, не изменение поведения.

| Сейчас | Цель |
|---|---|
| `page.tsx` (календарь/очередь: `planOv`, `cyc`, `ahead`, `ymd`) | `entities/program/lib/schedule.ts` (чистые функции, тесты) |
| `page.tsx` (сессия тренировки, `record`, суперсет-переходы) | `features/track-sets`, `features/manage-supersets`, `widgets/workout-session` |
| `page.tsx` (`finish`, курс, XP) | `features/finish-workout` (оркестрация) + `entities/progress/lib` (расчёт XP/курса) |
| `page.tsx` (редактор программы, шторка «Программа») | `features/edit-program`, `widgets/program-editor` |
| `page.tsx` (рабочий стол, календарь, «Тренировки») | `widgets/dashboard`, `widgets/workout-calendar`, `pages/home` |
| `page.tsx` (история) | `pages/history` |
| `page.tsx` (`Library`, детали упражнения) | `widgets/exercise-library`, `features/manage-favorites`, `features/replace-exercise` |
| `page.tsx` (профиль, онбординг, вход) | `pages/profile`, `features/auth`, `features/edit-profile` |
| `Food.tsx` | `widgets/nutrition-dashboard`, `features/track-nutrition`, `features/manage-food`, `features/manage-recipes` |
| `Body.tsx` | `widgets/progress-dashboard` (замеры + силовые графики) |
| `Plans.tsx` | `widgets/program-catalog` (внутри `pages/programs`) |
| `Profile.tsx` | `features/edit-profile`, формы настроек → `features/edit-settings` |
| `Sheet.tsx`, `InfoBtn.tsx`, `Pic`, `Stepper`, `SwipeRow` | `shared/ui` (Sheet, IconButton, Stepper, SwipeRow, MediaPic) |
| `theme.ts` | `shared/lib/theme` (+ палитры как конфиг) |
| `personal.ts` | типы → `entities/user`; `startKg/suggest/erng/isCompound` → `entities/exercise/lib` (см. решение D2); уровни → `entities/progress` |
| `game.ts` | `entities/progress/lib` (+ `mergeCfg` → `entities/program/lib`) |
| `nutrition.ts` (`targets`, `portion`) | `entities/food/lib`; `DISHES` → seed |
| `superset.ts` | `features/manage-supersets/lib` |
| `groups.ts` | `entities/exercise-category` (`tagsOf` остаётся как классификатор для импорта) |
| `library.ts`, `programs.ts` (данные), `foods.ts`, `media.ts` | только `prisma/seed/*` (одноразовый импорт), затем удаляются из runtime |
| `useNutri.ts` | временно `features/track-nutrition/model`, затем TanStack Query + очередь синхронизации |
| `globals.css` | `shared/styles` без визуальных изменений |
| `lib/auth.ts`, `lib/prisma.ts` | `src/server/auth`, `src/server/lib` |
| `app/api/*` | `app/api/*` остаются тонкими handler-ами → `src/server/services` → `repositories` |

### Серверный слой (`src/server`)
`repositories` — единственный код с Prisma; `services` — бизнес-правила и транзакции; `policies` — владелец/роль; `validators` — Zod; `auth` — сессии/OAuth. Импорт из клиента запрещается правилом ESLint (`import/no-restricted-paths` или `eslint-plugin-boundaries`) и `server-only`.

## 7. Риски архитектуры, которые надо снять до рефакторинга

1. **Логика зависит от русских названий упражнений** (`COMPOUND`, `ratio()` в `personal.ts`, таблица `SAFE` в `programs.ts`, `LOCAL_MEDIA`, избранное, `prevMap`, график силы). Когда названия станут редактируемыми в админке, это сломается → нужен стабильный `slug`/`logicKey` (решение D2).
2. **Идентичность по имени**: каталог RepDB мёржится с встроенным по `name.toLowerCase()`, внешний элемент **перекрывает** встроенный (теряется встроенная подсказка `tip`).
3. **Нет страховочной сетки**: ни одного теста. Критичные чистые функции (`planOv`, `targets`, `suggest`, XP) нужно сначала зафиксировать characterization-тестами, потом двигать.
4. **FSD-слой `pages` конфликтует с Next.js Pages Router**, если лежит в `src/pages` (решение D1).


## 8. Состояние после этапа 1 (срез «каркас FSD + серверный слой»)

Реализовано (код проверен: `tsc`, `eslint`, `madge`, 97 тестов, `next build` в среде с заглушкой Prisma):

```
app/                    маршруты Next.js (тонкие): page.tsx = реэкспорт, layout.tsx, api/*/route.ts
pages/README.md         заглушка: Next не принимает src/pages за Pages Router (решение D1, проверено сборкой)
instrumentation.ts      проверка конфигурации при старте production
src/
  pages/home/           HomePage.tsx (650 строк, было 780; нарезка на widgets/features — следующий срез)
  widgets/              nutrition-dashboard, progress-dashboard, program-catalog, exercise-library
  features/             edit-profile, manage-supersets, track-nutrition, auth
  entities/             user, exercise, program, progress, food, workout (у каждого index.ts — публичный API)
  shared/               ui (Sheet, InfoBtn, Pic, Stepper, SwipeRow), lib (date, id, theme), api (client), constants, styles
  server/               auth (сессии), lib (prisma, http, logger, startup), validators (Zod), repositories, services, policies
```

Автоматически проверяется (`npm run check`): типы, границы слоёв FSD и запрет импорта серверного кода из клиентского (ESLint `no-restricted-imports`, проверено на заведомо неверных импортах), отсутствие циклических зависимостей (`madge`), тесты.

Единый формат API: успех `{ data, meta? }`, ошибка `{ error: { code, message, details? } }`; клиент `shared/api/client.ts` разворачивает конверт и бросает `ApiError`.

Известные отступления от целевой структуры (сознательно оставлены до следующих этапов):
- Данные каталогов (`library.ts`, `catalog.ts`, `foods.ts`, `media.ts`) пока лежат в `entities/*/model` — переезжают в БД на этапе 4.
- `catalog.ts` содержит и данные пресетов, и логику подбора (`rx`, `forMe`, `SAFE`) — разделяются при переносе данных.
- Логика подбора нагрузки пока определяет «базовое» упражнение по названию (`entities/exercise/lib/progression.ts`) — заменяется атрибутами по решению D2.
- Межслайсовые импорты внутри одного слоя (например, `workout → program` по типам) пока разрешены; строгий запрет добавим после нарезки `HomePage`.
- `HomePage` остаётся крупным клиентским компонентом.


## 9. Состояние после этапа 1 (срез 2: нарезка `HomePage`)

`src/pages/home/ui/HomePage.tsx`: **780 → 144 строки**, чистая композиция. Что куда ушло:

| Было в `HomePage` | Стало |
|---|---|
| localStorage программ и сессии | `pages/home/model/useLocalStore` |
| профиль, настройки, вход, тема | `pages/home/model/useAccount` |
| история, очередь отправки, `prevMap`, дни с тренировками | `pages/home/model/useHistory` |
| опыт, уровень, питание за сегодня | `pages/home/model/gameState` (чистая функция) |
| идущая тренировка, запись подхода, отдых, суперсеты | `features/track-sets` (`useWorkoutSession`, чистые `afterRecord`, `canRemoveSet`) |
| завершение тренировки, сохранение, курс | `features/create-workout` (`finishWorkout`, `summarize`, `payloadOf`) + `CourseDoneSheet` |
| правки программы, смена дня в календаре, очередь тренировок, итог курса | чистые функции `entities/program/lib` (`editDay`, `changeSets`, `toggleSuperset`, `dayFromSession`, `setDayChoice`, `clearOverride`, `upcoming`, `courseView`, `completeWorkout`) |
| прошлые подходы, группировка истории | `entities/workout/lib/stats` |
| правила суперсетов | `entities/program/lib/superset` (доменные правила, не фича) |
| экран тренировки, список упражнений, завершение | `widgets/workout-session` |
| рабочий стол, курс, заголовок «Сегодня», карточка тренировки | `widgets/dashboard` |
| календарь и смена расписания дня | `widgets/workout-calendar` (+ `useCalendar`) |
| редактор программы | `widgets/program-editor` |
| карточка упражнения | `widgets/exercise-library` |
| верхняя и нижняя навигация | `widgets/navigation` |
| вкладки планов / профиля / истории | `pages/programs`, `pages/profile`, `pages/history` |
| сетевые вызовы | `entities/workout/api`, `shared/api/client` |

Границы теперь проверяются строже: **слайсы одного слоя (widgets / features / pages) не импортируют друг друга** (ESLint, проверено на заведомо неверных импортах). Единственное исключение — `pages/home`, которая по назначению собирает остальные страницы.

Известные остатки: `FoodView` (303 строки), `BodyView` и `Plans` перенесены целиком и ещё не разбиты; `entities` пока импортируют друг друга через публичные `index.ts` (program ↔ progress/user/exercise, workout → program); `catalog.ts` смешивает данные и логику (разделится при переносе данных в БД, этап 4).
