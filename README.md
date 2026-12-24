# Hero.Study навигация+

Модульный пользовательский скрипт (userscript) для **Tampermonkey / Violentmonkey**, расширяющий интерфейс **HeRo Study Space** (`https://admin.aogu.hero.study`).

Собирается с помощью **Vite + `vite-plugin-monkey`** в единый читаемый (не минифицированный) файл `dist/hero-study-navigation-plus.user.js`, совместимый с правилами **Greasy Fork**.

## Структура проекта

```text
├── src/
│   ├── main.js                 # Точка входа и маршрутизация по страницам
│   ├── features/
│   │   ├── diplom-print.js     # Стили печати диплома (/ru/diplom/print)
│   │   ├── navigation.js       # Быстрые кнопки навигации в заголовках страниц
│   │   ├── graduate-form.js    # Транслитерация и генерация email (/ru/graduate/update)
│   │   ├── fast-ratings.js     # Быстрые и каскадные кнопки рейтингов
│   │   ├── transcript.js       # Быстрые ссылки в таблице транскрипта
│   │   └── sync-watcher.js     # Автоотслеживание синхронизации ЕПВО
│   └── utils/
│       ├── gm.js               # Обертки над GM_addStyle и GM_notification
│       ├── dom.js              # waitForElement и findInputByLabel
│       ├── translit.js         # Транслитерация кириллицы (RU + KZ) в латиницу
│       ├── nav-buttons.js      # Стили и создание кнопок-иконок с подсказками
│       └── debug.js            # Debug-мост через CustomEvent (без unsafeWindow)
├── scripts/
│   └── generate-dev-stub.mjs   # Генератор локальной dev-заглушки (@require file:///)
├── dist/
│   ├── hero-study-navigation-plus.user.js      # Собранный скрипт (в Git для Greasy Fork)
│   └── hero-study-navigation-plus.dev.user.js  # Локальная dev-заглушка (в .gitignore)
├── archive/                    # Исторические снимки .txt (1.9.3–1.9.7)
├── vite.config.js              # Конфиг сборки и метаданные UserScript
├── AGENTS.md                   # Инструкции и правила проекта для AI-агента
└── package.json
```

## Локальная разработка (2 режима)

Сначала установите зависимости (один раз):

```powershell
npm install
```

### Вариант 1: Без сервера через локальный файл (`@require file:///`) — самый простой

1. В браузере откройте управление расширениями (`chrome://extensions` или `edge://extensions`), найдите **Tampermonkey / Violentmonkey** -> **Подробнее** -> включите **«Разрешить доступ к файловым URL-адресам»** (*Allow access to file URLs*).
2. Выполните сборку:
   ```powershell
   npm run build
   ```
3. Установите (или вставьте вручную) файл `dist/hero-study-navigation-plus.dev.user.js` в Tampermonkey / Violentmonkey (на время отладки отключите продакшн-версию скрипта, чтобы они не дублировали кнопки).
4. После каждой правки и `npm run build` просто нажимайте `F5` на странице Hero.Study.

### Вариант 2: Живой dev-сервер с HMR (`npm run dev`)

1. Запустите:
   ```powershell
   npm run dev
   ```
2. Откройте ссылку из терминала (обычно `http://localhost:5173/...`) и подтвердите установку dev-скрипта в Tampermonkey / Violentmonkey.
3. Изменения в `src/` будут подтягиваться автоматически.

## Подключение живого Chrome для AI-отладки (Chrome DevTools MCP)

Чтобы агент мог напрямую видеть DOM, стили, консоль и сетевые запросы в вашем рабочем Chrome (с уже установленным Tampermonkey/Violentmonkey и активной авторизацией в `admin.aogu.hero.study`):

1. В файле `C:\Users\user\.gemini\config\mcp_config.json` добавьте сервер `"chrome-devtools"` в секцию `mcpServers`:

```json
{
  "mcpServers": {
    "blender": {
      "command": "uv",
      "args": [
        "--directory",
        "F:\\AI\\Blender\\blender_mcp\\mcp",
        "run",
        "blender-mcp"
      ]
    },
    "chrome-devtools": {
      "command": "npx",
      "args": [
        "-y",
        "chrome-devtools-mcp@latest",
        "--autoConnect"
      ]
    }
  }
}
```

2. Перезапустите Antigravity App (или обновите MCP-серверы).
3. В вашем рабочем Chrome откройте вкладку `chrome://inspect/#remote-debugging` и включите флажок **«Enable remote debugging»**.
4. При первом подключении подтвердите запрос в Chrome — после этого агент сможет инспектировать живые страницы и вызывать debug-мост `hero-study:inspect` прямо в вашей сессии.

## Автоматическая выгрузка на Greasy Fork (GitHub Webhook)

1. Создайте публичный репозиторий на GitHub (например, `hero-study-navigation-plus`) и отправьте код:
   ```powershell
   # Вариант через GitHub CLI:
   gh repo create hero-study-navigation-plus --public --source=. --remote=origin --push

   # Либо вручную после создания пустого репозитория на GitHub:
   git remote add origin https://github.com/<user>/hero-study-navigation-plus.git
   git push -u origin main
   ```
2. На **Greasy Fork** откройте страницу вашего скрипта -> **Administer -> Sync** (синхронизация):
   - Укажите Raw-ссылку на собранный файл:
     `https://raw.githubusercontent.com/<user>/hero-study-navigation-plus/main/dist/hero-study-navigation-plus.user.js`
   - Сохраните настройки и скопируйте выданный **Webhook URL** (и **Secret**, если задан).
3. В GitHub откройте **Settings -> Webhooks -> Add webhook**:
   - **Payload URL**: вставьте Webhook URL из Greasy Fork.
   - **Content type**: `application/json`.
   - **Secret**: вставьте секрет (если есть).
   - **Events**: *Just the push event*.
4. **Дальнейшие релизы одной командой:**
   ```powershell
   npm version patch && git push
   ```
   *(в PowerShell 5.1: `npm version patch; if ($LASTEXITCODE -eq 0) { git push }`)*

   Команда автоматически поднимет версию в `package.json` и `@version` в заголовке скрипта, пересоберет `dist/hero-study-navigation-plus.user.js`, добавит его в коммит и отправит на GitHub, после чего Greasy Fork обновит скрипт по webhook.

> **Важно:** Greasy Fork обновляет скрипт только при увеличении `@version` и запрещает минифицированный код (`build.minify: false` уже настроено в `vite.config.js`).
