import { registerDebugState } from '../utils/debug.js';
import { addStyle } from '../utils/gm.js';

// --- БЛОК 2: Быстрые рейтинги (одиночные и ускоренные каскадные) ---
export function initFastRatings(path) {
    if (!path.includes('/subject/view-content')) return false;

    const BATCH_CONCURRENCY = 4;  // параллельных запросов одновременно (рекомендуется 3–5)
    const BATCH_START_DELAY = 60; // пауза (мс) между стартами задач
    const MAX_RETRIES = 1;        // число автоповторов при случайном сбое

    addStyle(`
        .hero-fast-btn-group { display: inline-flex; gap: 3px; margin-left: 8px; vertical-align: middle; position: relative; z-index: 10; white-space: nowrap; }
        .hero-fast-btn { padding: 0 7px; height: 22px; line-height: 20px; border: 1px solid #ccc; border-radius: 4px; background-color: #fff; cursor: pointer; font-weight: 600; font-size: 12px; color: #333; transition: all 0.2s ease; display: inline-flex; align-items: center; justify-content: center; pointer-events: auto !important; }
        .hero-fast-btn:hover { background-color: #e9ecef; }
        .hero-fast-btn.btn-1:hover, .hero-fast-btn.btn-up:hover { border-color: #0d6efd; color: #0d6efd; }
        .hero-fast-btn.btn-2:hover, .hero-fast-btn.btn-down:hover { border-color: #198754; color: #198754; }
        .hero-fast-btn.btn-up, .hero-fast-btn.btn-down { padding: 0 5px; color: #555; background-color: #f8f9fa; }
        .hero-fast-btn.queued { opacity: 0.55; pointer-events: none !important; background: #f8f9fa; border-style: dashed; }
        .hero-fast-btn.loading { opacity: 0.85; pointer-events: none !important; background: #e7f1ff; border-color: #86b7fe; border-style: solid; }
        .hero-fast-btn.success { background-color: #d1e7dd; border-color: #198754; color: #0f5132; }
        .hero-fast-btn.error { background-color: #f8d7da; border-color: #dc3545; color: #842029; }
        .hero-fast-btn.batch-stop { background-color: #fff3cd; border-color: #dc3545; color: #dc3545; }
        .hero-fast-row-active { outline: 2px solid #0d6efd !important; outline-offset: -2px; }
    `);

    const groupMetaMap = new WeakMap();
    const batchState = {
        running: false,
        cancelled: false
    };

    registerDebugState('fastRatings', () => ({ ...batchState }));

    const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && batchState.running) {
            batchState.cancelled = true;
        }
    });

    async function updateRating(url, newRating, button, rowTextNode, retriesLeft = MAX_RETRIES) {
        const originalText = button.dataset.origText || button.innerText;
        clearTimeout(button._resetTimer);

        button.classList.remove('queued', 'success', 'error');
        button.classList.add('loading');
        button.innerText = '⏳';

        try {
            const getResp = await fetch(url, { credentials: 'same-origin' });
            if (!getResp.ok) throw new Error(`GET ${getResp.status}`);
            const html = await getResp.text();

            const doc = new DOMParser().parseFromString(html, 'text/html');
            const form = doc.querySelector('form');
            if (!form) throw new Error('Форма не найдена');

            const formData = new FormData(form);
            formData.set('rating', newRating);
            const payload = new URLSearchParams(formData).toString();

            const postResp = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                credentials: 'same-origin',
                redirect: 'manual',
                body: payload
            });

            if (postResp.ok || postResp.type === 'opaqueredirect' || postResp.status === 302) {
                button.classList.remove('loading', 'queued');
                button.classList.add('success');
                button.innerText = '✔';

                if (rowTextNode) {
                    rowTextNode.nodeValue = rowTextNode.nodeValue.replace(/Рейтинг\s*№\s*\d+/, `Рейтинг №${newRating}`);
                }
                button._resetTimer = setTimeout(() => {
                    button.classList.remove('success');
                    button.innerText = originalText;
                }, 2000);
                return true;
            } else {
                throw new Error(`POST ${postResp.status}`);
            }
        } catch (error) {
            if (retriesLeft > 0 && !batchState.cancelled) {
                await sleep(300);
                return updateRating(url, newRating, button, rowTextNode, retriesLeft - 1);
            }

            console.error('Ошибка при обновлении:', error);
            button.classList.remove('loading', 'queued');
            button.classList.add('error');
            button.innerText = '✖';
            button._resetTimer = setTimeout(() => {
                button.classList.remove('error');
                button.innerText = originalText;
            }, 2000);
            return false;
        }
    }

    function collectContiguousSiblings(startItem) {
        const isSingleLessonItem = (el) =>
            el &&
            el.tagName === startItem.tagName &&
            el.querySelectorAll('.hero-fast-btn-group').length === 1;

        const prevItems = [];
        let curr = startItem.previousElementSibling;
        while (isSingleLessonItem(curr)) {
            prevItems.push(curr);
            curr = curr.previousElementSibling;
        }

        const nextItems = [];
        curr = startItem.nextElementSibling;
        while (isSingleLessonItem(curr)) {
            nextItems.push(curr);
            curr = curr.nextElementSibling;
        }

        return [...prevItems.reverse(), startItem, ...nextItems]
            .map(el => el.querySelector('.hero-fast-btn-group'))
            .filter(Boolean);
    }

    // Находит все группы кнопок строго внутри текущего блока (Лекция / Практика / Лабораторная)
    function getBlockBtnGroups(startBtnGroup) {
        let item = startBtnGroup;
        while (item && item.parentElement && item.parentElement !== document.body) {
            const parent = item.parentElement;

            if (
                item.tagName === 'LI' &&
                (parent.tagName === 'OL' || parent.tagName === 'UL') &&
                item.querySelectorAll('.hero-fast-btn-group').length === 1 &&
                item.querySelector('a[href*="/lesson/update/"]')
            ) {
                return collectContiguousSiblings(item);
            }

            if (
                item.tagName !== 'LI' &&
                parent.querySelectorAll('.hero-fast-btn-group').length > 1 &&
                item.querySelectorAll('.hero-fast-btn-group').length === 1
            ) {
                return collectContiguousSiblings(item);
            }

            item = parent;
        }
        return [startBtnGroup];
    }

    async function runBatchRating(startBtnGroup, targetRating, direction, triggerBtn) {
        if (batchState.running) {
            batchState.cancelled = true;
            return;
        }

        const blockGroups = getBlockBtnGroups(startBtnGroup);
        const startIndex = blockGroups.indexOf(startBtnGroup);
        if (startIndex === -1) return;

        const orderedGroups = direction === 'down'
            ? blockGroups.slice(startIndex)
            : blockGroups.slice(0, startIndex + 1).reverse();

        const alreadySetRegex = new RegExp(`Рейтинг\\s*№\\s*${targetRating}(?!\\d)`);

        // Отбираем только строки, где рейтинг действительно нужно поменять
        const tasks = orderedGroups
            .map(group => groupMetaMap.get(group))
            .filter(meta => meta && !(meta.ratingTextNode && alreadySetRegex.test(meta.ratingTextNode.nodeValue)))
            .map(meta => ({
                meta,
                targetBtn: targetRating === '1' ? meta.btn1 : meta.btn2,
                started: false
            }));

        if (tasks.length === 0) return;

        batchState.running = true;
        batchState.cancelled = false;

        const origArrowText = triggerBtn.dataset.origText || triggerBtn.innerText;
        const origArrowTitle = triggerBtn.title;
        triggerBtn.classList.add('batch-stop');
        triggerBtn.innerText = '⏹';
        triggerBtn.title = 'Остановить каскад (или нажмите Esc)';

        // Сразу переводим весь ряд в режим ожидания исполнения
        tasks.forEach(({ targetBtn }) => {
            clearTimeout(targetBtn._resetTimer);
            targetBtn.classList.remove('success', 'error', 'loading');
            targetBtn.classList.add('queued');
            targetBtn.innerText = '⏳';
        });

        let nextIndex = 0;
        const workerCount = Math.min(BATCH_CONCURRENCY, tasks.length);

        async function worker(workerId) {
            // Небольшой сдвиг старта потоков, чтобы не бить по серверу в одну миллисекунду
            if (workerId > 0) {
                await sleep(workerId * BATCH_START_DELAY);
            }

            while (!batchState.cancelled) {
                const currentIdx = nextIndex++;
                if (currentIdx >= tasks.length) break;

                const task = tasks[currentIdx];
                task.started = true;
                task.meta.row.classList.add('hero-fast-row-active');

                try {
                    await updateRating(task.meta.url, targetRating, task.targetBtn, task.meta.ratingTextNode);
                } finally {
                    task.meta.row.classList.remove('hero-fast-row-active');
                }

                if (!batchState.cancelled && BATCH_START_DELAY > 0) {
                    await sleep(BATCH_START_DELAY);
                }
            }
        }

        try {
            await Promise.all(
                Array.from({ length: workerCount }, (_, id) => worker(id))
            );
        } finally {
            // Если каскад был прерван — возвращаем нестартовавшим кнопкам исходный вид
            tasks.forEach(task => {
                if (!task.started) {
                    task.targetBtn.classList.remove('queued', 'loading');
                    task.targetBtn.innerText = task.targetBtn.dataset.origText || targetRating;
                }
            });

            triggerBtn.classList.remove('batch-stop');
            triggerBtn.innerText = origArrowText;
            triggerBtn.title = origArrowTitle;
            batchState.running = false;
            batchState.cancelled = false;
        }
    }

    function injectButtons() {
        const editLinks = document.querySelectorAll('a[href*="/lesson/update/"]');

        editLinks.forEach(link => {
            let row = link.parentElement;
            while (row && row !== document.body && row.offsetWidth < 300) {
                row = row.parentElement;
            }
            if (!row || row === document.body) return;

            if (row.querySelector('.hero-fast-btn-group')) return;

            const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, null, false);
            let ratingTextNode = null;
            let currentNode;
            while ((currentNode = walker.nextNode())) {
                if (currentNode.nodeValue.includes('Рейтинг №')) {
                    ratingTextNode = currentNode;
                    break;
                }
            }

            if (ratingTextNode) {
                const btnGroup = document.createElement('span');
                btnGroup.className = 'hero-fast-btn-group';

                const makeBtn = (className, text, title) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = `hero-fast-btn ${className}`;
                    btn.innerText = text;
                    btn.dataset.origText = text;
                    btn.title = title;
                    return btn;
                };

                const btnUp = makeBtn('btn-up', '↑', 'Рейтинг 1 для этого занятия и всех выше в блоке (Esc — стоп)');
                const btn1 = makeBtn('btn-1', '1', 'Установить Рейтинг 1');
                const btn2 = makeBtn('btn-2', '2', 'Установить Рейтинг 2');
                const btnDown = makeBtn('btn-down', '↓', 'Рейтинг 2 для этого занятия и всех ниже в блоке (Esc — стоп)');

                btnGroup.append(btnUp, btn1, btn2, btnDown);
                ratingTextNode.parentNode.insertBefore(btnGroup, ratingTextNode.nextSibling);

                groupMetaMap.set(btnGroup, {
                    url: link.href,
                    btn1,
                    btn2,
                    btnUp,
                    btnDown,
                    ratingTextNode,
                    row
                });

                btnUp.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    runBatchRating(btnGroup, '1', 'up', btnUp);
                };

                btn1.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    updateRating(link.href, '1', btn1, ratingTextNode);
                };

                btn2.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    updateRating(link.href, '2', btn2, ratingTextNode);
                };

                btnDown.onclick = function (e) {
                    e.preventDefault();
                    e.stopPropagation();
                    runBatchRating(btnGroup, '2', 'down', btnDown);
                };
            }
        });
    }

    setInterval(injectButtons, 1500);
    return true;
}
