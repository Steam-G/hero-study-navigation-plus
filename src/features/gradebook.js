import { registerDebugState } from '../utils/debug.js';
import { waitForElement } from '../utils/dom.js';
import { addStyle } from '../utils/gm.js';

const STORAGE_KEY = 'hero-study-gradebook-compact';
const COMPACT_CLASS = 'hero-gb-compact';
const EMPTY_FILTERS_CLASS = 'hero-gb-empty-filters';
const TOOLBAR_CLASS = 'hero-gb-toolbar';
const BTN_ID = 'hero-gb-compact-toggle';
const FIO_LEFT_VAR = '--hero-gb-fio-left';
const CONTAINER_WIDTH_VAR = '--hero-gb-container-w';
const WAIT_BTN_ID = 'hero-gb-select-waiting';
const WAIT_WRAP_CLASS = 'hero-gb-wait-wrap';
const RD_FAIL_CLASS = 'hero-gb-rd-fail';
const RD_PASS_THRESHOLD = 50;
const ABSENT_ZERO_BTN_ID = 'hero-gb-fill-absent-zero';
const MARK_FILLED_CLASS = 'hero-gb-mark-filled';
const FILL_STEP_DELAY_MS = 150;
const FILL_HIGHLIGHT_MS = 2500;
const FILL_DONE_BADGE_MS = 2000;
const ZERO_MARK_BTN_ID = 'hero-gb-select-zero-mark';
const ZERO_MARK_WRAP_CLASS = 'hero-gb-zero-mark-wrap';

const KNOWN_COLUMNS = new Set([
    'selection',
    'id',
    'learner_id',
    'status',
    'time',
    'rd',
    'appeal_old_mark',
    'appeal_mark',
    'mark',
    'comment',
    'comment_late',
    'absence_id',
    'siw_mark',
    'is_quiz',
    'previous_status',
    'qr_auto_set_status',
    'appeal_start',
    'change_source',
    'homework_mark',
]);

const COLUMN_WIDTHS = {
    selection: 40,
    id: 72,
    learner_id: 230,
    status: 134,
    time: 96,
    rd: 58,
    appeal_old_mark: 72,
    appeal_mark: 76,
    mark: 96,
    comment: 96,
    comment_late: 96,
    absence_id: 125,
    siw_mark: 86,
    is_quiz: 68,
    previous_status: 100,
    qr_auto_set_status: 132,
    appeal_start: 105,
    change_source: 105,
    homework_mark: 86,
};

function buildColumnWidthRules() {
    const scope = `.gradebook-view.${COMPACT_CLASS} .container-table table`;
    const rules = Object.entries(COLUMN_WIDTHS).map(([col, width]) => {
        const px = `${width}px`;
        return `
${scope} [data-hero-col="${col}"] {
    width: ${px} !important;
    min-width: ${px} !important;
    max-width: ${px} !important;
}`;
    });

    rules.push(`
${scope} [data-hero-col="other"] {
    width: 110px !important;
    min-width: 72px !important;
    max-width: 170px !important;
}`);

    return rules.join('\n');
}

function buildStyles() {
    const root = `.gradebook-view.${COMPACT_CLASS}`;
    const table = `${root} .container-table table`;
    const mainTable = `${root} .container-table table:not(.fixed)`;

    return `
/* Кнопка переключения компактного вида (видна в обоих режимах) */
.gradebook-view .nav-btn-group.${TOOLBAR_CLASS} {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    flex-wrap: wrap !important;
}

#${BTN_ID} {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 35px;
    padding: 0 14px;
    border-radius: 18px;
    border: 1px solid #c5d0de;
    background: #ffffff;
    color: #323945;
    font: 600 12px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    box-shadow: 0 2px 6px rgba(50, 57, 69, 0.08);
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
    white-space: nowrap;
}

#${BTN_ID}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

#${BTN_ID}.is-active {
    background: #2d67c4;
    border-color: #2d67c4;
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(45, 103, 196, 0.25);
}

#${BTN_ID}.is-active:hover {
    background: #2355a6;
    border-color: #2355a6;
    color: #ffffff;
}

#${BTN_ID}::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #9aa5b5;
    flex-shrink: 0;
}

#${BTN_ID}.is-active::before {
    background: #9effb8;
}

/* Кнопка выбора строк со статусом «Ожидание» (видна в обоих режимах) */
.gradebook-view .count-learner-info .${WAIT_WRAP_CLASS},
.gradebook-view .count-learner-info .${ZERO_MARK_WRAP_CLASS} {
    display: inline-flex !important;
    align-items: center !important;
    gap: 8px !important;
}

#${WAIT_BTN_ID},
#${ZERO_MARK_BTN_ID} {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 24px;
    padding: 0 10px;
    border-radius: 12px;
    border: 1px solid #576478;
    background: #ffffff;
    color: #576478;
    font: 600 11px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    white-space: nowrap;
    vertical-align: middle;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${WAIT_BTN_ID}:hover:not(:disabled),
#${ZERO_MARK_BTN_ID}:hover:not(:disabled) {
    background: #576478;
    color: #ffffff;
}

#${WAIT_BTN_ID}.is-active,
#${ZERO_MARK_BTN_ID}.is-active {
    background: #2d67c4;
    border-color: #2d67c4;
    color: #ffffff;
}

#${WAIT_BTN_ID}.is-active:hover:not(:disabled),
#${ZERO_MARK_BTN_ID}.is-active:hover:not(:disabled) {
    background: #2355a6;
    border-color: #2355a6;
    color: #ffffff;
}

#${WAIT_BTN_ID}:disabled,
#${ZERO_MARK_BTN_ID}:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    pointer-events: auto;
}

/* Кнопка заполнения 0 для отсутствующих с РД ≥ 50 и пустой оценкой */
#${ABSENT_ZERO_BTN_ID} {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 24px;
    padding: 0 10px;
    border-radius: 12px;
    border: 1px solid #c9563c;
    background: #ffffff;
    color: #b83b20;
    font: 600 11px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    white-space: nowrap;
    vertical-align: middle;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${ABSENT_ZERO_BTN_ID}:hover:not(:disabled) {
    background: #d14124;
    border-color: #d14124;
    color: #ffffff;
}

#${ABSENT_ZERO_BTN_ID}.is-done {
    background: #2e7d32;
    border-color: #2e7d32;
    color: #ffffff;
}

#${ABSENT_ZERO_BTN_ID}.is-done:hover:not(:disabled) {
    background: #256628;
    border-color: #256628;
    color: #ffffff;
}

#${ABSENT_ZERO_BTN_ID}:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    pointer-events: auto;
}

.gradebook-view input[name="mark"].${MARK_FILLED_CLASS} {
    border-color: #2e7d32 !important;
    background-color: #edf7ed !important;
    box-shadow: 0 0 0 2px rgba(46, 125, 50, 0.2) !important;
}

/* Базовая компактная геометрия таблицы */
${table} {
    border-collapse: separate !important;
    border-spacing: 0 !important;
}

${mainTable} {
    display: table !important;
    table-layout: fixed !important;
    width: max-content !important;
    min-width: 100% !important;
}

${root} .container-table table.fixed {
    max-width: var(${CONTAINER_WIDTH_VAR}, 100%) !important;
    overflow: hidden !important;
    scroll-behavior: auto !important;
}

${root} .container-table table.fixed thead {
    display: table !important;
    table-layout: fixed !important;
    width: max-content !important;
}

${table} thead tr:first-child th,
${table} tbody tr td {
    box-sizing: border-box !important;
    min-width: 0 !important;
    border-right: 1px solid #e6ebf2 !important;
    border-bottom: 1px solid #edf1f7 !important;
    vertical-align: middle !important;
}

${table} thead tr:first-child th {
    padding: 6px 6px !important;
    line-height: 1.2 !important;
    font-size: 11px !important;
    background-color: #f7f9fc !important;
    white-space: normal !important;
    overflow-wrap: break-word;
    word-break: normal !important;
}

${table} thead tr:first-child th a[data-sort] {
    padding: 2px 16px 2px 0 !important;
    line-height: 1.2 !important;
    font-size: 11px !important;
    align-items: center !important;
    min-height: 0 !important;
    width: 100% !important;
    box-sizing: border-box !important;
}

${table} thead tr:first-child th a[data-sort]::before,
${table} thead tr:first-child th a[data-sort]::after {
    right: -2px !important;
    width: 16px !important;
    font-size: 16px !important;
}

/* Скрытие пустой строки фильтров */
${table} thead tr.filters.${EMPTY_FILTERS_CLASS} {
    display: none !important;
}

/* Плотные строки + зебра + hover */
${table} tbody tr {
    background-color: #ffffff;
    transition: background-color 0.12s ease;
}

${table} tbody tr:nth-child(even) {
    background-color: #fafbfd;
}

${table} tbody tr td {
    padding: 5px 6px !important;
    line-height: 1.25 !important;
    font-size: 12px !important;
}

${table} tbody tr:hover,
${table} tbody tr:hover td {
    background-color: #eef4ff !important;
}

/* Точные ширины столбцов */
${buildColumnWidthRules()}

/* Выравнивание и особенности отдельных столбцов */
${table} [data-hero-col="selection"] {
    text-align: center !important;
    padding: 4px !important;
}

${table} [data-hero-col="id"],
${table} [data-hero-col="status"],
${table} [data-hero-col="time"],
${table} [data-hero-col="rd"],
${table} [data-hero-col="appeal_old_mark"],
${table} [data-hero-col="appeal_mark"],
${table} [data-hero-col="mark"],
${table} [data-hero-col="comment"],
${table} [data-hero-col="comment_late"],
${table} [data-hero-col="siw_mark"],
${table} [data-hero-col="is_quiz"],
${table} [data-hero-col="previous_status"],
${table} [data-hero-col="qr_auto_set_status"],
${table} [data-hero-col="appeal_start"],
${table} [data-hero-col="change_source"],
${table} [data-hero-col="homework_mark"] {
    text-align: center !important;
}

${table} thead [data-hero-col="rd"],
${table} thead [data-hero-col="appeal_old_mark"],
${table} thead [data-hero-col="appeal_mark"],
${table} thead [data-hero-col="comment"],
${table} thead [data-hero-col="comment_late"] {
    text-align: center !important;
}

${table} [data-hero-col="learner_id"] {
    text-align: left !important;
    white-space: normal !important;
    word-break: break-word !important;
    padding: 5px 8px !important;
}

${table} [data-hero-col="time"] {
    white-space: normal !important;
    line-height: 1.2 !important;
    font-variant-numeric: tabular-nums;
}

${table} [data-hero-col="rd"],
${table} [data-hero-col="appeal_old_mark"],
${table} [data-hero-col="appeal_mark"],
${table} [data-hero-col="siw_mark"],
${table} [data-hero-col="homework_mark"],
${table} [data-hero-col="is_quiz"] {
    font-variant-numeric: tabular-nums;
}

/* Лёгкий визуальный акцент на колонке «Выставить оценку» */
${table} thead th[data-hero-col="mark"] {
    background-color: #edf3fc !important;
}

${table} tbody tr:not(:hover) td[data-hero-col="mark"] {
    background-color: rgba(45, 103, 196, 0.035) !important;
}

/* Бейдж присутствия */
${table} .scoring_status_container {
    max-width: 122px !important;
    width: 100% !important;
    padding: 3px 6px !important;
    font-size: 11px !important;
    line-height: 1.2 !important;
    white-space: nowrap !important;
    box-shadow: 0 2px 4px rgba(25, 29, 34, 0.14) !important;
    margin: 0 auto !important;
}

/* Поле ввода оценки */
${table} input[name="mark"] {
    width: 68px !important;
    max-width: 76px !important;
    height: 26px !important;
    padding: 2px 6px !important;
    text-align: center !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    border: 1px solid #c5d0de !important;
    border-radius: 4px !important;
    background: #ffffff !important;
    box-sizing: border-box !important;
    -moz-appearance: textfield;
    appearance: textfield;
    transition: border-color 0.15s ease, box-shadow 0.15s ease !important;
}

${table} input[name="mark"]::-webkit-outer-spin-button,
${table} input[name="mark"]::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
}

${table} input[name="mark"]:focus {
    border-color: #2d67c4 !important;
    box-shadow: 0 0 0 2px rgba(45, 103, 196, 0.2) !important;
    outline: none !important;
}

/* Компактные чекбоксы */
${table} thead .field-radio::before,
${table} tbody .field-radio::before {
    width: 20px !important;
    height: 20px !important;
    inset: 0 !important;
    margin: auto !important;
}

${table} thead .field-radio::after,
${table} tbody .field-radio::after {
    inset: 0 !important;
    margin: auto !important;
}

/* Sticky-закрепление слева: чекбокс + ФИО студента (выше z-index: 10 у td сайта) */
${table} th[data-hero-col="selection"],
${table} td[data-hero-col="selection"] {
    position: sticky !important;
    left: 0 !important;
    z-index: 20 !important;
}

${table} th[data-hero-col="learner_id"],
${table} td[data-hero-col="learner_id"] {
    position: sticky !important;
    left: var(${FIO_LEFT_VAR}, 40px) !important;
    z-index: 20 !important;
    box-shadow: 2px 0 4px -1px rgba(25, 29, 34, 0.08) !important;
}

${table} thead th[data-hero-col="selection"],
${table} thead th[data-hero-col="learner_id"] {
    z-index: 25 !important;
    background-color: #f7f9fc !important;
}

${table} tbody tr td[data-hero-col="selection"],
${table} tbody tr td[data-hero-col="learner_id"] {
    background-color: #ffffff !important;
}

${table} tbody tr:nth-child(even) td[data-hero-col="selection"],
${table} tbody tr:nth-child(even) td[data-hero-col="learner_id"] {
    background-color: #fafbfd !important;
}

${table} tbody tr:hover td[data-hero-col="selection"],
${table} tbody tr:hover td[data-hero-col="learner_id"] {
    background-color: #eef4ff !important;
}

/* Ссылки «Добавить» в комментариях */
${table} td[data-hero-col="comment"] a,
${table} td[data-hero-col="comment_late"] a {
    font-size: 11px !important;
    white-space: nowrap !important;
}

/* Подсветка строк с недопуском (РД < 50 или отсутствует) — работает в обоих режимах */
.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS},
.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS} > td,
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS} > td,
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:nth-child(even) > td,
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:not(:hover) > td[data-hero-col="mark"],
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="selection"],
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="learner_id"],
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:nth-child(even) > td[data-hero-col="selection"],
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:nth-child(even) > td[data-hero-col="learner_id"] {
    background-color: #fff1f2 !important;
}

.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS}:hover,
.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td,
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td,
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td[data-hero-col="selection"],
.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td[data-hero-col="learner_id"] {
    background-color: #ffe2e5 !important;
}

.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS} > td:first-child {
    box-shadow: inset 3px 0 0 #d14124 !important;
}

.gradebook-view.${COMPACT_CLASS} .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="learner_id"]:first-child {
    box-shadow: inset 3px 0 0 #d14124, 2px 0 4px -1px rgba(25, 29, 34, 0.08) !important;
}

.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="rd"] {
    color: #c62828 !important;
    font-weight: 700 !important;
}
`;
}

function isCompactEnabled() {
    try {
        return localStorage.getItem(STORAGE_KEY) !== '0';
    } catch (_) {
        return true;
    }
}

function saveCompactEnabled(enabled) {
    try {
        localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch (_) {
        // Игнорируем ошибку доступа к localStorage
    }
}

function dispatchResizeSync() {
    window.dispatchEvent(new Event('resize'));
    requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
    });
}

function detectColumnKey(th, sampleTd, dropMap, index) {
    if (dropMap.has(index)) {
        const key = dropMap.get(index);
        return KNOWN_COLUMNS.has(key) ? key : 'other';
    }

    if (
        th?.querySelector('input[name="selection_all"], input[type="checkbox"].select-on-check-all') ||
        sampleTd?.querySelector('input[name="selection[]"], input[type="checkbox"]')
    ) {
        return 'selection';
    }

    const sortAttr = th?.querySelector('a[data-sort]')?.getAttribute('data-sort')?.trim();
    if (sortAttr && KNOWN_COLUMNS.has(sortAttr)) {
        return sortAttr;
    }

    if (sampleTd) {
        if (sampleTd.classList.contains('status_column')) return 'status';
        if (sampleTd.classList.contains('time')) return 'time';
        if (sampleTd.classList.contains('change-status') || sampleTd.querySelector('input[name="mark"]')) {
            return 'mark';
        }
        if (sampleTd.classList.contains('add_comment_column')) return 'comment';
        if (sampleTd.classList.contains('add_comment_late_column')) return 'comment_late';
    }

    const text = (th?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (text === 'рд') return 'rd';
    if (text.includes('до апелл')) return 'appeal_old_mark';
    if (text.includes('после апелл')) return 'appeal_mark';

    return 'other';
}

function isElementVisible(el) {
    if (!el) return false;
    return el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
}

function buildColumnMap(view, mainTable) {
    const dropMap = new Map();
    view.querySelectorAll('#invoDropListColumn input[column]').forEach(input => {
        const idx = Number(input.value);
        const col = input.getAttribute('column')?.trim();
        if (Number.isInteger(idx) && idx >= 0 && col) {
            dropMap.set(idx, col);
        }
    });

    const headRow = mainTable.querySelector('thead tr:first-child');
    if (!headRow) return [];

    const ths = Array.from(headRow.children);
    const sampleRow = mainTable.querySelector('tbody tr');
    const sampleTds = sampleRow ? Array.from(sampleRow.children) : [];

    return ths.map((th, i) => detectColumnKey(th, sampleTds[i], dropMap, i));
}

function tagTable(table, columnMap) {
    let changed = false;

    table.querySelectorAll('thead tr, tbody tr').forEach(tr => {
        const isFilterRow = tr.classList.contains('filters') && tr.parentElement?.tagName === 'THEAD';
        if (isFilterRow) {
            const isEmpty = !tr.querySelector('input, select, textarea, button');
            if (isEmpty !== tr.classList.contains(EMPTY_FILTERS_CLASS)) {
                tr.classList.toggle(EMPTY_FILTERS_CLASS, isEmpty);
                changed = true;
            }
        }

        Array.from(tr.children).forEach((cell, i) => {
            const colKey = columnMap[i];
            if (!colKey) return;
            if (cell.dataset.heroCol !== colKey) {
                cell.dataset.heroCol = colKey;
                changed = true;
            }
        });
    });

    return changed;
}

function tagColumns(view) {
    const mainTable = view.querySelector('#model-grid table:not(.fixed)');
    if (!mainTable) return { mappedColumns: [], hasEmptyFilters: false, changed: false };

    const columnMap = buildColumnMap(view, mainTable);
    let changed = tagTable(mainTable, columnMap);

    const fixedTable = view.querySelector('#model-grid table.fixed');
    if (fixedTable) {
        if (tagTable(fixedTable, columnMap)) {
            changed = true;
        }
    }

    const headRow = mainTable.querySelector('thead tr:first-child');
    const selIdx = columnMap.indexOf('selection');
    const fioIdx = columnMap.indexOf('learner_id');
    const hasVisibleSelectionBeforeFio =
        selIdx !== -1 &&
        fioIdx !== -1 &&
        selIdx < fioIdx &&
        isElementVisible(headRow?.children[selIdx]);

    const fioLeft = hasVisibleSelectionBeforeFio ? `${COLUMN_WIDTHS.selection}px` : '0px';
    if (view.style.getPropertyValue(FIO_LEFT_VAR) !== fioLeft) {
        view.style.setProperty(FIO_LEFT_VAR, fioLeft);
        changed = true;
    }

    syncContainerWidth(view);

    const hasEmptyFilters = !!mainTable.querySelector(`thead tr.filters.${EMPTY_FILTERS_CLASS}`);
    const rdResult = markRdFailRows(mainTable, columnMap);
    if (rdResult.changed) {
        changed = true;
    }

    return { mappedColumns: columnMap, hasEmptyFilters, rdFailCount: rdResult.failCount, changed };
}

function parseRdCell(rdCell) {
    const raw = (rdCell?.textContent || '').replace(/\s+/g, ' ').trim();
    const isMissing = raw === '' || raw === '-' || raw === '—' || raw === '–';
    const value = isMissing ? NaN : Number(raw.replace(',', '.'));
    const isPass = !isMissing && Number.isFinite(value) && value >= RD_PASS_THRESHOLD;
    const isFail = isMissing || (Number.isFinite(value) && value < RD_PASS_THRESHOLD);
    return { isMissing, value, isPass, isFail };
}

function getAbsentZeroTargets(view) {
    const mainTable = view.querySelector('#model-grid table:not(.fixed)');
    const hasRdColumn = !!mainTable?.querySelector('thead [data-hero-col="rd"]');
    if (!hasRdColumn) {
        return { hasRdColumn: false, targets: [] };
    }

    const targets = [];
    mainTable.querySelectorAll('tbody tr').forEach(tr => {
        const badge = tr.querySelector('.scoring_status_container');
        const hasAbsentClass = !!badge && badge.classList.contains('scoring_status_3');
        const badgeText = (badge?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const isAbsent = hasAbsentClass || badgeText === 'отсутствовал';
        if (!isAbsent) return;

        const rdInfo = parseRdCell(tr.querySelector('td[data-hero-col="rd"]'));
        if (!rdInfo.isPass) return;

        const input = tr.querySelector(
            'td[data-hero-col="mark"] input[name="mark"], td.change-status input[name="mark"], input[name="mark"]'
        );
        if (!input || input.disabled || input.readOnly) return;
        if ((input.value || '').trim() !== '') return;

        targets.push({ row: tr, input });
    });

    return { hasRdColumn: true, targets };
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function isZeroMarkRow(tr) {
    const markCell = tr.querySelector('td[data-hero-col="mark"], td.change-status');
    if (!markCell) return false;

    const input = markCell.querySelector('input[name="mark"]');
    const raw = (input ? input.value : markCell.textContent || '')
        .replace(/\s+/g, ' ')
        .trim();
    if (raw === '') return false;

    const num = Number(raw.replace(',', '.'));
    return Number.isFinite(num) && num === 0;
}

function getZeroMarkSelectionSnapshot(view) {
    const mainTable = view.querySelector('#model-grid table:not(.fixed)');
    const allCheckboxes = [];
    const zeroMarkCheckboxes = [];
    let checkedCount = 0;
    let zeroMarkCheckedCount = 0;

    if (mainTable) {
        mainTable.querySelectorAll('tbody tr').forEach(tr => {
            const cb = tr.querySelector(
                'input[type="checkbox"][name="selection[]"], td:first-child input[type="checkbox"]'
            );
            if (!cb) return;

            allCheckboxes.push(cb);
            if (cb.checked) checkedCount++;

            if (isZeroMarkRow(tr)) {
                zeroMarkCheckboxes.push(cb);
                if (cb.checked) zeroMarkCheckedCount++;
            }
        });
    }

    const isOnlyZeroMarkSelected =
        zeroMarkCheckboxes.length > 0 &&
        zeroMarkCheckedCount === zeroMarkCheckboxes.length &&
        checkedCount === zeroMarkCheckboxes.length;

    return {
        allCheckboxes,
        zeroMarkCheckboxes,
        checkedCount,
        zeroMarkCheckedCount,
        isOnlyZeroMarkSelected,
    };
}

function applyRowSelection(view, allCheckboxes, targetSet) {
    allCheckboxes.forEach(cb => {
        cb.checked = targetSet.has(cb);
    });

    const allSelected =
        allCheckboxes.length > 0 && targetSet.size === allCheckboxes.length;

    view.querySelectorAll('#model-grid input.select-on-check-all').forEach(checkAll => {
        checkAll.checked = allSelected;
    });

    const triggerInput = allCheckboxes[0];
    if (triggerInput) {
        triggerInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
}

function markRdFailRows(mainTable, columnMap) {
    const hasRdColumn = columnMap.includes('rd') || !!mainTable.querySelector('thead [data-hero-col="rd"]');
    let failCount = 0;
    let changed = false;

    mainTable.querySelectorAll('tbody tr').forEach(tr => {
        const rdCell = hasRdColumn ? tr.querySelector('td[data-hero-col="rd"]') : null;
        if (!rdCell) {
            if (tr.classList.contains(RD_FAIL_CLASS)) {
                tr.classList.remove(RD_FAIL_CLASS);
                changed = true;
            }
            return;
        }

        const { isMissing, isFail } = parseRdCell(rdCell);

        if (isFail !== tr.classList.contains(RD_FAIL_CLASS)) {
            tr.classList.toggle(RD_FAIL_CLASS, isFail);
            changed = true;
        }

        if (isFail) {
            failCount++;
            const nextTitle = isMissing ? 'Недопуск: РД отсутствует' : 'Недопуск: РД < 50';
            if (rdCell.title !== nextTitle) {
                rdCell.title = nextTitle;
                rdCell.dataset.heroRdTitle = '1';
                changed = true;
            }
        } else if (rdCell.dataset.heroRdTitle === '1') {
            rdCell.removeAttribute('title');
            delete rdCell.dataset.heroRdTitle;
            changed = true;
        }
    });

    return { failCount, changed };
}

function syncContainerWidth(view) {
    const container = view.querySelector('.container-table');
    if (!container) return;
    const widthPx = `${container.clientWidth}px`;
    if (container.clientWidth > 0 && view.style.getPropertyValue(CONTAINER_WIDTH_VAR) !== widthPx) {
        view.style.setProperty(CONTAINER_WIDTH_VAR, widthPx);
    }
}

function getSelectionSnapshot(view) {
    const mainTable = view.querySelector('#model-grid table:not(.fixed)');
    const allCheckboxes = [];
    const waitingCheckboxes = [];
    let checkedCount = 0;
    let waitingCheckedCount = 0;

    if (mainTable) {
        mainTable.querySelectorAll('tbody tr').forEach(tr => {
            const cb = tr.querySelector(
                'input[type="checkbox"][name="selection[]"], td:first-child input[type="checkbox"]'
            );
            if (!cb) return;

            allCheckboxes.push(cb);
            if (cb.checked) checkedCount++;

            const hasWaitClass = !!tr.querySelector('.scoring_status_container.scoring_status_0');
            const badgeText = (tr.querySelector('.scoring_status_container')?.textContent || '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();
            const isWaiting = hasWaitClass || badgeText === 'ожидание';

            if (isWaiting) {
                waitingCheckboxes.push(cb);
                if (cb.checked) waitingCheckedCount++;
            }
        });
    }

    const isOnlyWaitingSelected =
        waitingCheckboxes.length > 0 &&
        waitingCheckedCount === waitingCheckboxes.length &&
        checkedCount === waitingCheckboxes.length;

    return {
        allCheckboxes,
        waitingCheckboxes,
        checkedCount,
        waitingCheckedCount,
        isOnlyWaitingSelected,
    };
}

export function initGradebookCompact(path) {
    if (!/\/gradebook\/(\d+|view)(?:\/|$)/i.test(path)) return false;

    addStyle(buildStyles());

    let compact = isCompactEnabled();
    let lastMappedColumns = [];
    let lastHasEmptyFilters = false;
    let observer = null;
    let rafId = 0;
    let selectionListenersBound = false;
    let isFillingAbsentZero = false;
    let fillDoneTimer = 0;
    let fillDoneCount = 0;

    function updateToggleButton(btn) {
        btn.classList.toggle('is-active', compact);
        btn.setAttribute('aria-pressed', String(compact));
        btn.textContent = compact ? 'Компактный вид: ВКЛ' : 'Компактный вид: ВЫКЛ';
        btn.title = compact
            ? 'Переключить на стандартную ширину столбцов'
            : 'Включить компактную ширину столбцов';
    }

    function updateWaitingButton(view) {
        const btn = document.getElementById(WAIT_BTN_ID);
        if (!btn) return;

        const { waitingCheckboxes, isOnlyWaitingSelected } = getSelectionSnapshot(view);
        const waitingCount = waitingCheckboxes.length;

        btn.disabled = waitingCount === 0;
        btn.classList.toggle('is-active', isOnlyWaitingSelected);
        btn.setAttribute('aria-pressed', String(isOnlyWaitingSelected));
        btn.textContent = isOnlyWaitingSelected ? 'Снять выбор' : 'Выбрать';

        if (waitingCount === 0) {
            btn.title = 'Нет строк со статусом «Ожидание»';
        } else if (isOnlyWaitingSelected) {
            btn.title = 'Снять выделение со всех строк';
        } else {
            btn.title = `Выбрать все строки со статусом «Ожидание» (${waitingCount})`;
        }
    }

    function toggleSelectWaiting(view) {
        const snapshot = getSelectionSnapshot(view);
        if (snapshot.waitingCheckboxes.length === 0) return;

        const targetSet = snapshot.isOnlyWaitingSelected
            ? new Set()
            : new Set(snapshot.waitingCheckboxes);

        applyRowSelection(view, snapshot.allCheckboxes, targetSet);
        updateWaitingButton(view);
        updateZeroMarkButton(view);
    }

    function updateZeroMarkButton(view) {
        const btn = document.getElementById(ZERO_MARK_BTN_ID);
        if (!btn) return;

        const { zeroMarkCheckboxes, isOnlyZeroMarkSelected } = getZeroMarkSelectionSnapshot(view);
        const count = zeroMarkCheckboxes.length;

        btn.disabled = count === 0;
        btn.classList.toggle('is-active', isOnlyZeroMarkSelected);
        btn.setAttribute('aria-pressed', String(isOnlyZeroMarkSelected));

        if (isOnlyZeroMarkSelected) {
            btn.textContent = 'Снять выбор (0)';
            btn.title = 'Снять выделение со всех строк';
        } else if (count > 0) {
            btn.textContent = `Выбрать с 0 (${count})`;
            btn.title = `Выбрать все строки с оценкой 0 (${count})`;
        } else {
            btn.textContent = 'Выбрать с 0';
            btn.title = 'Нет строк с оценкой 0';
        }
    }

    function toggleSelectZeroMark(view) {
        const snapshot = getZeroMarkSelectionSnapshot(view);
        if (snapshot.zeroMarkCheckboxes.length === 0) return;

        const targetSet = snapshot.isOnlyZeroMarkSelected
            ? new Set()
            : new Set(snapshot.zeroMarkCheckboxes);

        applyRowSelection(view, snapshot.allCheckboxes, targetSet);
        updateWaitingButton(view);
        updateZeroMarkButton(view);
    }

    function ensureZeroMarkButton(view) {
        const mainTable = view.querySelector('#model-grid table:not(.fixed)');
        const hasMarkColumn = !!mainTable?.querySelector(
            'thead [data-hero-col="mark"], tbody td.change-status, tbody input[name="mark"]'
        );
        const hasCheckboxes = !!mainTable?.querySelector(
            'tbody input[type="checkbox"][name="selection[]"], tbody td:first-child input[type="checkbox"]'
        );

        let btn = document.getElementById(ZERO_MARK_BTN_ID);
        if (!hasMarkColumn || !hasCheckboxes) {
            if (btn) {
                const wrap = btn.closest(`.${ZERO_MARK_WRAP_CLASS}`);
                if (wrap) wrap.remove();
                else btn.remove();
            }
            return;
        }

        const statsRow = view.querySelector('.count-learner-info');
        const navGroup = view.querySelector('.nav-btn-group');

        if (!btn) {
            btn = document.createElement('button');
            btn.id = ZERO_MARK_BTN_ID;
            btn.type = 'button';
            btn.addEventListener('click', () => {
                toggleSelectZeroMark(view);
            });
        }

        if (statsRow) {
            let wrap = statsRow.querySelector(`.${ZERO_MARK_WRAP_CLASS}`);
            if (!wrap) {
                wrap = document.createElement('div');
                wrap.className = ZERO_MARK_WRAP_CLASS;
                statsRow.appendChild(wrap);
            }
            if (btn.parentElement !== wrap) {
                wrap.appendChild(btn);
            }
        } else if (navGroup && btn.parentElement !== navGroup) {
            navGroup.appendChild(btn);
        }

        updateZeroMarkButton(view);
    }

    function ensureWaitingButton(view) {
        const waitStat = view.querySelector('.count-learner-info i.statusCount[data-id="0"]');
        const statsRow = view.querySelector('.count-learner-info');
        const navGroup = view.querySelector('.nav-btn-group');

        let btn = document.getElementById(WAIT_BTN_ID);
        if (!btn) {
            btn = document.createElement('button');
            btn.id = WAIT_BTN_ID;
            btn.type = 'button';
            btn.addEventListener('click', () => {
                toggleSelectWaiting(view);
            });
        }

        if (waitStat && waitStat.parentElement) {
            waitStat.parentElement.classList.add(WAIT_WRAP_CLASS);
            if (btn.parentElement !== waitStat.parentElement) {
                waitStat.insertAdjacentElement('afterend', btn);
            }
        } else if (statsRow) {
            if (btn.parentElement !== statsRow) {
                statsRow.appendChild(btn);
            }
        } else if (navGroup && btn.parentElement !== navGroup) {
            navGroup.appendChild(btn);
        }

        updateWaitingButton(view);
    }

    function updateAbsentZeroButton(view) {
        const btn = document.getElementById(ABSENT_ZERO_BTN_ID);
        if (!btn) return;
        if (isFillingAbsentZero) return;

        if (fillDoneTimer) {
            btn.disabled = true;
            btn.classList.add('is-done');
            btn.textContent = `Готово: ${fillDoneCount}`;
            btn.title = `Проставлен 0 для ${fillDoneCount} отсутствующих студентов`;
            return;
        }

        const { targets } = getAbsentZeroTargets(view);
        const count = targets.length;

        btn.disabled = count === 0;
        btn.classList.remove('is-done');
        btn.textContent = count > 0 ? `Поставить 0 (${count})` : 'Поставить 0';
        btn.title =
            count > 0
                ? `Проставить оценку 0 для отсутствующих с РД ≥ 50 и пустой ячейкой (${count})`
                : 'Нет отсутствующих с РД ≥ 50 и пустой оценкой';
    }

    async function runFillAbsentZero(view) {
        if (isFillingAbsentZero) return;

        const { hasRdColumn, targets } = getAbsentZeroTargets(view);
        if (!hasRdColumn || targets.length === 0) return;

        const confirmed = window.confirm(
            `Проставить оценку 0 для ${targets.length} отсутствующих студентов с РД ≥ 50 и пустой ячейкой оценки?`
        );
        if (!confirmed) return;

        const btn = document.getElementById(ABSENT_ZERO_BTN_ID);
        clearTimeout(fillDoneTimer);
        fillDoneTimer = 0;
        isFillingAbsentZero = true;

        if (btn) {
            btn.disabled = true;
            btn.classList.remove('is-done');
        }

        let filled = 0;
        try {
            for (let i = 0; i < targets.length; i++) {
                const { input } = targets[i];
                if (!input.isConnected || input.disabled || input.readOnly) continue;
                if ((input.value || '').trim() !== '') continue;

                if (btn) {
                    btn.textContent = `Заполняю ${i + 1}/${targets.length}...`;
                }

                input.value = '0';
                input.dispatchEvent(new Event('input', { bubbles: true }));
                input.dispatchEvent(new Event('change', { bubbles: true }));

                input.classList.add(MARK_FILLED_CLASS);
                setTimeout(() => {
                    input.classList.remove(MARK_FILLED_CLASS);
                }, FILL_HIGHLIGHT_MS);

                filled++;

                if (i < targets.length - 1) {
                    await sleep(FILL_STEP_DELAY_MS);
                }
            }
        } finally {
            isFillingAbsentZero = false;
            if (filled > 0) {
                fillDoneCount = filled;
                fillDoneTimer = setTimeout(() => {
                    fillDoneTimer = 0;
                    updateAbsentZeroButton(view);
                }, FILL_DONE_BADGE_MS);
            }
            updateAbsentZeroButton(view);
        }
    }

    function ensureAbsentZeroButton(view) {
        const { hasRdColumn } = getAbsentZeroTargets(view);
        let btn = document.getElementById(ABSENT_ZERO_BTN_ID);

        if (!hasRdColumn) {
            if (btn) btn.remove();
            return;
        }

        const absentStat = view.querySelector('.count-learner-info i.statusCount[data-id="3"]');
        const statsRow = view.querySelector('.count-learner-info');
        const navGroup = view.querySelector('.nav-btn-group');

        if (!btn) {
            btn = document.createElement('button');
            btn.id = ABSENT_ZERO_BTN_ID;
            btn.type = 'button';
            btn.addEventListener('click', () => {
                runFillAbsentZero(view);
            });
        }

        if (absentStat && absentStat.parentElement) {
            absentStat.parentElement.classList.add(WAIT_WRAP_CLASS);
            if (btn.parentElement !== absentStat.parentElement) {
                absentStat.insertAdjacentElement('afterend', btn);
            }
        } else if (statsRow) {
            if (btn.parentElement !== statsRow) {
                statsRow.appendChild(btn);
            }
        } else if (navGroup && btn.parentElement !== navGroup) {
            navGroup.appendChild(btn);
        }

        updateAbsentZeroButton(view);
    }

    function bindSelectionListeners(view) {
        if (selectionListenersBound) return;
        selectionListenersBound = true;

        const scheduleSelectionUpdate = () => {
            requestAnimationFrame(() => {
                updateWaitingButton(view);
                updateZeroMarkButton(view);
            });
        };

        const scheduleMarkUpdate = () => {
            requestAnimationFrame(() => {
                updateAbsentZeroButton(view);
                updateZeroMarkButton(view);
            });
        };

        view.addEventListener('input', event => {
            const target = event.target;
            if (target instanceof HTMLInputElement && target.matches('input[name="mark"]')) {
                scheduleMarkUpdate();
            }
        });

        view.addEventListener('change', event => {
            const target = event.target;
            if (!(target instanceof HTMLInputElement)) return;
            if (
                target.matches('input[name="selection[]"]') ||
                target.matches('input.select-on-check-all')
            ) {
                scheduleSelectionUpdate();
            }
            if (target.matches('input[name="mark"]')) {
                scheduleMarkUpdate();
            }
        });

        view.addEventListener('click', event => {
            const target = event.target;
            if (
                target instanceof Element &&
                target.closest('#showRow .icon-wrapper, input.select-on-check-all')
            ) {
                scheduleSelectionUpdate();
            }
        });
    }

    function applyMode(view) {
        view.classList.toggle(COMPACT_CLASS, compact);
        const btn = document.getElementById(BTN_ID);
        if (btn) updateToggleButton(btn);
    }

    function ensureToggleButton(view) {
        const navGroup = view.querySelector('.nav-btn-group');
        if (!navGroup) return;

        navGroup.classList.add(TOOLBAR_CLASS);

        let btn = document.getElementById(BTN_ID);
        if (btn) {
            updateToggleButton(btn);
            return;
        }

        btn = document.createElement('button');
        btn.id = BTN_ID;
        btn.type = 'button';
        updateToggleButton(btn);

        btn.addEventListener('click', () => {
            compact = !compact;
            saveCompactEnabled(compact);
            applyMode(view);
            tagColumns(view);
            dispatchResizeSync();
        });

        navGroup.appendChild(btn);
    }

    function refresh(view, forceSync = false) {
        ensureToggleButton(view);
        ensureWaitingButton(view);
        applyMode(view);
        const { mappedColumns, hasEmptyFilters, changed } = tagColumns(view);
        lastMappedColumns = mappedColumns;
        lastHasEmptyFilters = hasEmptyFilters;
        updateWaitingButton(view);
        ensureAbsentZeroButton(view);
        ensureZeroMarkButton(view);

        if (changed || forceSync) {
            dispatchResizeSync();
        }
    }

    function scheduleRefresh(view) {
        if (rafId) return;
        rafId = requestAnimationFrame(() => {
            rafId = 0;
            refresh(view, false);
        });
    }

    waitForElement('.gradebook-view #model-grid table', () => {
        const view = document.querySelector('.gradebook-view');
        if (!view) return;

        bindSelectionListeners(view);
        refresh(view, true);

        window.addEventListener('resize', () => {
            syncContainerWidth(view);
        });

        if (observer) observer.disconnect();
        observer = new MutationObserver(() => {
            scheduleRefresh(view);
        });
        observer.observe(view, { childList: true, subtree: true });
    });

    registerDebugState('gradebook', () => {
        const view = document.querySelector('.gradebook-view');
        const container = document.querySelector('.gradebook-view .container-table');
        const mainTable = document.querySelector('.gradebook-view #model-grid table:not(.fixed)');
        const snapshot = view ? getSelectionSnapshot(view) : null;
        const zeroMarkSnapshot = view ? getZeroMarkSelectionSnapshot(view) : null;
        const absentZero = view ? getAbsentZeroTargets(view) : null;
        const rdFailCount = mainTable ? mainTable.querySelectorAll(`tbody tr.${RD_FAIL_CLASS}`).length : null;
        return {
            compact,
            mappedColumns: lastMappedColumns,
            hasEmptyFilters: lastHasEmptyFilters,
            waitingCount: snapshot ? snapshot.waitingCheckboxes.length : null,
            onlyWaitingSelected: snapshot ? snapshot.isOnlyWaitingSelected : null,
            zeroMarkCount: zeroMarkSnapshot ? zeroMarkSnapshot.zeroMarkCheckboxes.length : null,
            onlyZeroMarkSelected: zeroMarkSnapshot ? zeroMarkSnapshot.isOnlyZeroMarkSelected : null,
            absentZeroTargetsCount: absentZero ? absentZero.targets.length : null,
            rdFailCount,
            tableScrollWidth: container ? container.scrollWidth : null,
            containerWidth: container ? container.clientWidth : null,
            tableRectWidth: mainTable ? Math.round(mainTable.getBoundingClientRect().width) : null,
        };
    });

    return true;
}
