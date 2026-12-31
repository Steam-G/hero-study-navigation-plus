# AGENTS.md — `Hero.Study навигация+`

Этот файл задает контекст и правила работы для AI-агентов в проекте `Hero.Study навигация+`.

## Обзор проекта

Модульный userscript для **Tampermonkey / Violentmonkey**, расширяющий интерфейс административной панели **HeRo Study Space** (`https://admin.aogu.hero.study/...`).
Сборка выполняется через **Vite + `vite-plugin-monkey`**. Итоговый бандл `dist/hero-study-navigation-plus.user.js` публикуется и автосинхронизируется с **Greasy Fork**.

## Карта модулей

- `src/main.js` — точка входа: сразу запускает ночной режим (`document-start`), а остальные фичи и debug-мост подключает после готовности DOM.
- `src/features/dark-mode.js` — ночной режим на всех страницах `admin.aogu.hero.study/*` (кроме `/print` и `@media print`) с переключателем в шапке выдвижного меню.
- `src/features/diplom-print.js` — стили переноса текста для `/ru/diplom/print`.
- `src/features/navigation.js` — кнопки быстрого перехода рядом с `<h1>` на страницах `/ru/learner/*`, `/ru/diplom/*`, `/ru/graduate/*`, `/ru/sync-data/view`.
- `src/features/graduate-form.js` — транслитерация «Имя En» / «Фамилия En» и генерация email на `/ru/graduate/update`.
- `src/features/fast-ratings.js` — одиночные и параллельные каскадные кнопки «Рейтинг №1 / №2» (`↑`, `1`, `2`, `↓`) на `/subject/view-content/*`.
- `src/features/transcript.js` — кнопки перехода к массовой регистрации в таблице транскрипта `/ru/transcript/*` (`semesterMap`).
- `src/features/sync-watcher.js` — автоотслеживание статуса синхронизации ЕПВО на `/ru/sync-data/view`.
- `src/features/sync-view.js` — компактный вид страницы синхронизации (`/(ru|kk|en)/sync-data/view`), карточка основной информации 3×2 со статус-бейджами, гибридный дашборд с приоритетной группировкой ошибок, фильтрами по статусу, копированием ошибок, свёрнутыми успешными и пропущенными разделами.
- `src/features/gradebook.js` — компактная таблица ведомости (`/*/gradebook/*`), sticky-закрепление ФИО и чекбоксов, скрытие пустых фильтров, переключатель режима, выбор строк со статусом «Ожидание», выбор строк с оценкой `0`, заполнение `0` для отсутствующих с РД ≥ 50 и подсветка недопуска (РД < 50).
- `src/features/iup-view.js` — компактный вид страницы ИУП (`/*/individual-education-plan/view`), карточка основной информации в 2 столбца, сжатие ширин столбцов и читаемость таблицы дисциплин со sticky-закреплением, а также сетка сворачиваемых дополнительных разделов.
- `src/features/transcript-view.js` — компактный вид страницы транскрипта (`/*/transcript/{id}` / `/*/transcript/view`), карточка основной информации в 2 столбца с акцентами GPA/красный диплом, компактная таблица оценок с подсветкой ячеек < 50% и сетка сворачиваемых дополнительных разделов с быстрыми кнопками `+`.
- `src/features/reference-modal.js` — модальное окно «Сформировать Справку» с динамической подгрузкой организаций/шаблонов из `/*/reference/index`, вызываемое кнопкой «Справки» на странице транскрипта.
- `src/utils/gm.js` — безопасные обертки над `GM_addStyle` и `GM_notification`.
- `src/utils/dom.js` — `waitForElement` (`MutationObserver`) и `findInputByLabel`.
- `src/utils/translit.js` — транслитерация кириллицы (RU + KZ) в латиницу и `attachTranslitButton`.
- `src/utils/nav-buttons.js` — единые стили и `createButtons` с защитой от повторной обертки заголовка.
- `src/utils/debug.js` — debug-мост между песочницей Tampermonkey и консолью страницы (без `unsafeWindow`).
- `scripts/generate-dev-stub.mjs` — генерация локальной dev-заглушки `dist/hero-study-navigation-plus.dev.user.js` с `@require file:///...`.
- `archive/` — исторические `.txt`-снимки версий `1.9.3`–`1.9.7`.

## Команды сборки и релиза

- `npm run dev` — локальный dev-сервер Vite + `vite-plugin-monkey` с горячим обновлением.
- `npm run build` — сборка `dist/hero-study-navigation-plus.user.js` и перегенерация локальной заглушки `dist/hero-study-navigation-plus.dev.user.js`.
- `npm version patch` (или `minor` / `major`) — обновление версии в `package.json`, автоматическая пересборка и `git add dist/hero-study-navigation-plus.user.js` (хук `scripts.version`).

**Обязательное правило:** после любых правок в `src/` всегда запускайте `npm run build`, чтобы `dist/hero-study-navigation-plus.user.js` оставался актуальным.

## Ограничения Greasy Fork и совместимости

1. **Никогда не включайте минификацию** (`build.minify: false` в `vite.config.js`). Правила Greasy Fork строго запрещают минифицированный и обфусцированный код.
2. **Не добавляйте `dist/hero-study-navigation-plus.user.js` в `.gitignore`.** Greasy Fork забирает собранный файл напрямую из GitHub Raw. Игнорируется только локальная заглушка `dist/*.dev.user.js`.
3. **Не добавляйте новые `@grant` (включая `unsafeWindow`) без согласования с пользователем.** Новые разрешения блокируют тихое фоновое автообновление скрипта у уже установивших его пользователей. Текущий список: только `GM_addStyle` и `GM_notification`.
4. Синтаксическую валидность сборки проверяйте командой `node --check dist/hero-study-navigation-plus.user.js`.
5. **Не упоминать и не описывать ЕПВО / синхронизацию ЕПВО** в публичных текстах (`README.md`, `USERSCRIPT_META.description`, заметках к релизам и описаниях для Greasy Fork). Сами рабочие модули в `src/` при этом сохраняются без изменений.

## Протокол живой отладки (Chrome DevTools MCP)

При подключенном MCP-сервере `chrome-devtools` к рабочему Chrome с открытой сессией `https://admin.aogu.hero.study`:

- Проверка структуры DOM и внедренных элементов: `take_snapshot` (при необходимости с `verbose: true`).
- Проверка ошибок, предупреждений и логов `[Hero.Study навигация+]`: `list_console_messages`.
- Инспекция запросов API / форм (`POST /lesson/update/*`, `GET /ru/sync-data/view`): `list_network_requests` и `get_network_request`.
- Проверка стилей: `get_css_styles`.
- Чтение состояния скрипта из изолированной песочницы через `evaluate_script`:

```js
() => {
  document.dispatchEvent(new CustomEvent('hero-study:inspect'));
  return JSON.parse(document.documentElement.dataset.heroNavDebug || '{}');
}
```
