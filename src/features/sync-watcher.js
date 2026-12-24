import { registerDebugState } from '../utils/debug.js';
import { waitForElement } from '../utils/dom.js';
import { addStyle, notify } from '../utils/gm.js';

// --- БЛОК 4: Автоотслеживание статуса синхронизации ЕПВО ---
export function initSyncDataWatcher(path) {
    if (!path.includes('/ru/sync-data/view')) return false;

    const SYNC_CONFIG = {
        INTERVAL_MS: 4000,
        PENDING_STATUSES: ['в очереди', 'в процессе', 'обработка', 'в обработке', 'ожидание'],
        AUTO_RELOAD_ON_CHANGE: true,
        NOTIFY_ON_CHANGE: true
    };

    const watcherState = {
        active: false,
        initialStatus: null,
        lastStatus: null,
        attempts: 0
    };

    registerDebugState('syncWatcher', () => ({ ...watcherState }));

    addStyle(`
        .hero-sync-wrap {
            margin-left: 10px;
            font-size: 12px;
            color: #555;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            vertical-align: middle;
        }
        .hero-sync-badge {
            padding: 2px 8px;
            border-radius: 10px;
            background: #e8f0fe;
            color: #1967d2;
            font-weight: 500;
        }
        .hero-sync-badge.done {
            background: #e6f4ea;
            color: #137333;
        }
        .hero-sync-badge.warn {
            background: #fff3cd;
            color: #856404;
        }
        .hero-sync-btn {
            padding: 1px 8px;
            font-size: 11px;
            cursor: pointer;
            border: 1px solid #ccc;
            border-radius: 4px;
            background: #fff;
            color: #333;
            transition: background-color 0.2s ease;
        }
        .hero-sync-btn:hover {
            background: #e9ecef;
        }
    `);

    function getSyncValueCell(doc, labelRegex) {
        const rows = doc.querySelectorAll('table tr');
        for (const row of rows) {
            const cells = row.querySelectorAll('th, td');
            if (cells.length >= 2 && labelRegex.test(cells[0].textContent.replace(/\s+/g, ' ').trim())) {
                return cells[1];
            }
        }
        return null;
    }

    function initSyncWatcher(statusCell) {
        if (!statusCell || statusCell.querySelector('.hero-sync-wrap')) return;

        const normalize = (str) => str.replace(/\s+/g, ' ').trim();
        const isPending = (text) => SYNC_CONFIG.PENDING_STATUSES.includes(text.toLowerCase());

        const initialStatus = normalize(statusCell.textContent);
        watcherState.initialStatus = initialStatus;
        watcherState.lastStatus = initialStatus;
        if (!isPending(initialStatus)) return;

        const originalTitle = document.title;
        let isPolling = false;
        let timerId = null;
        let attempts = 0;

        const uiWrap = document.createElement('span');
        uiWrap.className = 'hero-sync-wrap';

        const badge = document.createElement('span');
        badge.className = 'hero-sync-badge';
        badge.textContent = '⏳ отслеживание...';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'hero-sync-btn';
        toggleBtn.textContent = 'Пауза';

        uiWrap.append(badge, toggleBtn);
        statusCell.appendChild(uiWrap);

        function stopPolling(reasonText, isWarn = false) {
            isPolling = false;
            watcherState.active = false;
            clearTimeout(timerId);
            toggleBtn.textContent = 'Возобновить';
            badge.classList.toggle('warn', isWarn);
            if (reasonText) badge.textContent = reasonText;
            document.title = originalTitle;
        }

        function startPolling() {
            if (isPolling) return;
            isPolling = true;
            watcherState.active = true;
            badge.classList.remove('warn', 'done');
            toggleBtn.textContent = 'Пауза';
            document.title = `⏳ ${originalTitle}`;
            checkStatus();
        }

        toggleBtn.addEventListener('click', () => {
            if (isPolling) {
                stopPolling('⏸ на паузе');
            } else {
                startPolling();
            }
        });

        async function checkStatus() {
            if (!isPolling) return;
            attempts++;
            watcherState.attempts = attempts;
            badge.textContent = `⏳ проверка #${attempts}...`;

            try {
                const response = await fetch(window.location.href, {
                    credentials: 'same-origin',
                    cache: 'no-store'
                });

                if (response.redirected && !response.url.includes('sync-data/view')) {
                    stopPolling('⚠️ сессия истекла', true);
                    return;
                }

                if (!response.ok) throw new Error(`HTTP ${response.status}`);

                const html = await response.text();
                const doc = new DOMParser().parseFromString(html, 'text/html');
                const newStatusCell = getSyncValueCell(doc, /статус синхронизации/i);

                if (!newStatusCell) throw new Error('Ячейка статуса не найдена');

                const newStatus = normalize(newStatusCell.textContent);
                watcherState.lastStatus = newStatus;

                if (newStatus.toLowerCase() !== initialStatus.toLowerCase() && !isPending(newStatus)) {
                    isPolling = false;
                    watcherState.active = false;
                    clearTimeout(timerId);
                    document.title = `✅ [${newStatus}] ${originalTitle}`;

                    if (SYNC_CONFIG.NOTIFY_ON_CHANGE) {
                        notify({
                            title: 'Синхронизация ЕПВО завершена',
                            text: `Запись ${originalTitle.split('|')[0].trim()}: ${newStatus}`,
                            timeout: 6000,
                            onclick: () => window.focus()
                        });
                    }

                    if (SYNC_CONFIG.AUTO_RELOAD_ON_CHANGE) {
                        badge.classList.remove('warn');
                        badge.classList.add('done');
                        badge.textContent = `✅ ${newStatus} — обновляю...`;
                        window.location.reload();
                    } else {
                        statusCell.textContent = newStatus;
                        const liveDateCell = getSyncValueCell(document, /дата и время синхронизации/i);
                        const newDateCell = getSyncValueCell(doc, /дата и время синхронизации/i);
                        if (liveDateCell && newDateCell) {
                            liveDateCell.textContent = normalize(newDateCell.textContent);
                        }
                    }
                    return;
                }

                badge.classList.remove('warn');
                badge.textContent = `⏳ ${newStatus.toLowerCase()} (проверок: ${attempts})`;
            } catch (err) {
                console.warn('[Hero.Study Sync Watcher]', err);
                badge.classList.add('warn');
                badge.textContent = '⚠️ ошибка сети, повтор...';
            }

            if (isPolling) {
                timerId = setTimeout(checkStatus, SYNC_CONFIG.INTERVAL_MS);
            }
        }

        startPolling();
    }

    waitForElement('table', () => {
        const statusCell = getSyncValueCell(document, /статус синхронизации/i);
        if (statusCell) {
            initSyncWatcher(statusCell);
        }
    });

    return true;
}
