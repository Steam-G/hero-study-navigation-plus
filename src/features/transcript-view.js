import { registerDebugState } from '../utils/debug.js';
import { waitForElement } from '../utils/dom.js';
import { addStyle } from '../utils/gm.js';

const STORAGE_KEY = 'hero-study-transcript-compact';
const COMPACT_CLASS = 'hero-tr-compact';
const META_EXPANDED_CLASS = 'hero-tr-meta-expanded';
const ACTION_BAR_CLASS = 'hero-tr-action-bar';
const MAIN_BAR_CLASS = 'hero-tr-main-bar';
const MAIN_HEADER_CLASS = 'hero-tr-main-header';
const EXTRA_TOOLBAR_CLASS = 'hero-tr-extra-toolbar';
const EXTRA_GRID_CLASS = 'hero-tr-extra-grid';
const EXTRA_CARD_CLASS = 'hero-tr-extra-card';
const ACC_BAR_CLASS = 'hero-tr-acc-bar';
const ACC_TOGGLE_CLASS = 'hero-tr-acc-toggle';
const ACC_ADD_CLASS = 'hero-tr-acc-add';
const COUNT_CLASS = 'hero-tr-count';
const HSCROLL_CLASS = 'hero-tr-has-hscroll';

const BTN_ID = 'hero-tr-compact-toggle';
const META_TOGGLE_BTN_ID = 'hero-tr-toggle-meta';
const TOGGLE_ALL_BTN_ID = 'hero-tr-toggle-all-extra';

const HALF_ROWS_VAR = '--hero-tr-half-rows';
const CONTAINER_W_VAR = '--hero-tr-container-w';
const STICKY2_LEFT_VAR = '--hero-tr-sticky2-left';

const TRANSCRIPT_PATH_RE = /^\/(?:ru|kk|en)\/transcript\/(?:view|\d+)(?:\/|$)/i;
const FAIL_MARK_THRESHOLD = 50;

const MAIN_COLUMN_SPECS = {
    selection: { w: 36, fixed: true },
    id: { w: 56, fixed: true },
    subject_id: { w: 96, fixed: true },
    semester: { w: 108, fixed: true },
    subject_name: { w: 245, fixed: false },
    mark_pct: { w: 80, fixed: true },
    mark_type: { w: 128, fixed: true },
    gradebook: { w: 92, fixed: true },
    iep: { w: 92, fixed: true },
    user_id: { w: 185, fixed: false },
    created_at: { w: 106, fixed: true },
    updated_at: { w: 106, fixed: true },
    efx: { w: 44, fixed: true },
};

const EXTRA_COLUMN_SPECS = {
    selection: { w: 36, fixed: true },
    id: { w: 60, fixed: true },
    practice_id: { w: 60, fixed: true },
    research_work_id: { w: 64, fixed: true },
    subject_id: { w: 92, fixed: true },
    semester: { w: 98, fixed: true },
    subject_name: { w: 160, fixed: false },
    name: { w: 160, fixed: false },
    new_subject_id: { w: 220, fixed: false },
    practice: { w: 205, fixed: false },
    employee_id: { w: 190, fixed: false },
    companies_id: { w: 145, fixed: false },
    university_document_id: { w: 160, fixed: false },
    project_id: { w: 145, fixed: false },
    research_work_theme_id: { w: 215, fixed: false },
    diploma_theme: { w: 205, fixed: false },
    status: { w: 108, fixed: true },
    approve_status: { w: 82, fixed: true },
    rating: { w: 60, fixed: true },
    ects: { w: 48, fixed: true },
    credit_count: { w: 62, fixed: true },
    transfer_id: { w: 66, fixed: true },
    lecture_count: { w: 58, fixed: true },
    laboratory_count: { w: 88, fixed: true },
    practice_count: { w: 88, fixed: true },
    code: { w: 56, fixed: true },
    rating_passed: { w: 92, fixed: true },
    name_transfer: { w: 74, fixed: true },
    type: { w: 108, fixed: false },
    module: { w: 135, fixed: false },
    count_in_calculation: { w: 96, fixed: true },
    semester_number: { w: 82, fixed: true },
    netting_subject_id: { w: 155, fixed: false },
    practice_start: { w: 96, fixed: true },
    practice_end: { w: 96, fixed: true },
    netting_iep_id: { w: 96, fixed: true },
    manual: { w: 96, fixed: true },
    view_module: { w: 120, fixed: true },
    view_module_tpl: { w: 135, fixed: true },
    year_of_study: { w: 88, fixed: true },
    type_control: { w: 135, fixed: false },
    netting_module_id: { w: 135, fixed: false },
};

const KNOWN_SORT_MAP = new Map([
    ['subject_id', 'subject_id'],
    ['semester_id', 'semester'],
    ['mark', 'rating'],
    ['type', 'type'],
    ['user_id', 'user_id'],
    ['created_at', 'created_at'],
    ['updated_at', 'updated_at'],
    ['efx', 'efx'],
    ['name', 'name'],
    ['rating', 'rating'],
    ['ects', 'ects'],
    ['credit_count', 'credit_count'],
    ['semester_number', 'semester_number'],
    ['code', 'code'],
    ['lecture_count', 'lecture_count'],
    ['laboratory_count', 'laboratory_count'],
    ['practice_count', 'practice_count'],
    ['rating_passed', 'rating_passed'],
    ['practice_start', 'practice_start'],
    ['practice_end', 'practice_end'],
    ['diploma_theme', 'diploma_theme'],
    ['netting_iep_id', 'netting_iep_id'],
    ['netting_subject_id', 'netting_subject_id'],
    ['netting_module_id', 'netting_module_id'],
    ['manual', 'manual'],
    ['year_of_study', 'year_of_study'],
    ['type_control', 'type_control'],
    ['approve_status', 'approve_status'],
    ['transfer_id', 'transfer_id'],
    ['name_transfer', 'name_transfer'],
    ['new_subject_id', 'new_subject_id'],
    ['practice_id', 'practice_id'],
    ['employee_id', 'employee_id'],
    ['companies_id', 'companies_id'],
    ['university_document_id', 'university_document_id'],
    ['research_work_id', 'research_work_id'],
    ['project_id', 'project_id'],
    ['research_work_theme_id', 'research_work_theme_id'],
    ['count_in_calculation', 'count_in_calculation'],
    ['transcript_subject_module_id', 'module'],
]);

function buildWidthRule(scope, col, spec) {
    const px = `${spec.w}px`;
    const maxLine = spec.fixed ? `\n    max-width: ${px} !important;` : '';
    return `
${scope} [data-hero-col="${col}"] {
    width: ${px} !important;
    min-width: ${px} !important;${maxLine}
}`;
}

function buildColumnWidthRules() {
    const root = `.transcript-view.${COMPACT_CLASS}`;
    const mainScope = `${root} #model-gridtranscript .container-table table`;
    const extraScope = `${root} .${EXTRA_GRID_CLASS} .container-table table`;
    const rules = [];

    Object.entries(MAIN_COLUMN_SPECS).forEach(([col, spec]) => {
        rules.push(buildWidthRule(mainScope, col, spec));
    });
    rules.push(`
${mainScope} [data-hero-col="other"] {
    width: 115px !important;
    min-width: 72px !important;
}`);

    Object.entries(EXTRA_COLUMN_SPECS).forEach(([col, spec]) => {
        rules.push(buildWidthRule(extraScope, col, spec));
    });
    rules.push(`
${extraScope} [data-hero-col="other"] {
    width: 115px !important;
    min-width: 72px !important;
}`);

    return rules.join('\n');
}

function buildStyles() {
    const root = `.transcript-view.${COMPACT_CLASS}`;
    const table = `${root} .container-table table`;
    const mainGridTable = `${root} #model-gridtranscript .container-table table`;
    const extraScrollTable = `${root} .${EXTRA_GRID_CLASS} .container-table.${HSCROLL_CLASS} table`;

    return `
/* Верхняя панель с переключателем компактного вида (видна в обоих режимах) */
.transcript-view .content-page-navigations.${ACTION_BAR_CLASS} {
    display: flex !important;
    align-items: center !important;
    justify-content: flex-end !important;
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

/* Вспомогательные заголовки и обёртки скрыты при выключенном компактном режиме */
.transcript-view:not(.${COMPACT_CLASS}) .${MAIN_HEADER_CLASS},
.transcript-view:not(.${COMPACT_CLASS}) .${EXTRA_TOOLBAR_CLASS},
.transcript-view:not(.${COMPACT_CLASS}) .${ACC_BAR_CLASS} {
    display: none !important;
}

.transcript-view:not(.${COMPACT_CLASS}) .${EXTRA_GRID_CLASS},
.transcript-view:not(.${COMPACT_CLASS}) .${EXTRA_CARD_CLASS} {
    display: block !important;
}

/* =====================================================================
 * БЛОК А: Основная информация (2 столбца 50% / 50%, компактные строки)
 * ===================================================================== */
${root} .content-page-navigations.${ACTION_BAR_CLASS} {
    margin-bottom: 8px !important;
    min-height: 0 !important;
    height: auto !important;
    padding: 4px 0 !important;
}

${root} > .viewTableWrapper:has(table.detail-view) {
    margin-bottom: 12px !important;
}

${root} .viewTableWrapper--title {
    height: 38px !important;
    min-height: 38px !important;
    line-height: 38px !important;
    padding: 0 36px 0 14px !important;
    font-size: 13.5px !important;
    font-weight: 600 !important;
}

${root} .viewTableWrapper:not(.active) > table.detail-view {
    display: block !important;
    width: 100% !important;
}

${root} .viewTableWrapper:not(.active) > table.detail-view > tbody {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    grid-auto-flow: column !important;
    grid-template-rows: repeat(var(${HALF_ROWS_VAR}, 7), auto) !important;
    width: 100% !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr {
    min-height: 28px !important;
    grid-template-columns: 178px minmax(0, 1fr) !important;
    box-sizing: border-box !important;
    border-top: none !important;
    border-bottom: 1px solid #e6ebf2 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="left"] {
    border-left: 1px solid #d3dbe8 !important;
    border-right: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="right"] {
    border-left: none !important;
    border-right: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-first="1"] {
    border-top: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-last="1"] {
    border-bottom: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr > th {
    padding: 4px 12px !important;
    font-size: 10px !important;
    line-height: 1.2 !important;
    box-sizing: border-box !important;
    align-content: center !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr > td {
    padding: 4px 12px !important;
    font-size: 12.5px !important;
    line-height: 1.3 !important;
    box-sizing: border-box !important;
    align-content: center !important;
    overflow-wrap: anywhere;
}

/* Смысловые акценты: GPA и «Претендует на красный диплом» */
${root} .hero-tr-cell-gpa {
    color: #1d4f9c !important;
    font-weight: 700 !important;
    font-size: 13.5px !important;
    font-variant-numeric: tabular-nums;
}

${root} .hero-tr-honors-badge {
    display: inline-flex;
    align-items: center;
    padding: 1px 8px;
    border-radius: 10px;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
    width: fit-content;
}

${root} .hero-tr-honors-badge.is-no {
    background: #eef1f5;
    color: #7b8799;
    border: 1px solid #d3dbe8;
}

${root} .hero-tr-honors-badge.is-yes {
    background: #fef3c7;
    color: #92400e;
    border: 1px solid #fcd34d;
}

@media (max-width: 1100px) {
    ${root} .viewTableWrapper:not(.active) > table.detail-view > tbody {
        grid-template-columns: 1fr !important;
        grid-auto-flow: row !important;
        grid-template-rows: none !important;
    }

    ${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="right"] {
        border-left: 1px solid #d3dbe8 !important;
    }

    ${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="right"][data-hero-tr-first="1"] {
        border-top: none !important;
    }
}

/* =====================================================================
 * БЛОК Б: Главная таблица оценок и общие компактные стили таблиц
 * ===================================================================== */
${root} .content-page-navigations.${MAIN_BAR_CLASS} {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 12px !important;
    flex-wrap: wrap !important;
    height: auto !important;
    min-height: 0 !important;
    margin: 10px 0 6px !important;
    padding: 0 2px !important;
}

${root} .${MAIN_HEADER_CLASS} {
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

${root} .hero-tr-main-title {
    font-size: 16px;
    font-weight: 700;
    color: #191d22;
    line-height: 1.25;
}

#${META_TOGGLE_BTN_ID} {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 11px;
    border-radius: 13px;
    border: 1px solid #c5d0de;
    background: #ffffff;
    color: #475569;
    font: 600 11.5px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    white-space: nowrap;
    margin-left: 4px;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

#${META_TOGGLE_BTN_ID}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

#${META_TOGGLE_BTN_ID}.is-active {
    background: #eef4ff;
    border-color: #2d67c4;
    color: #1d4f9c;
}

#${META_TOGGLE_BTN_ID}.is-active:hover {
    background: #e1ecff;
}

/* Скрытие столбцов «Выставил», «Создано в», «Обновлено в» по умолчанию */
${root}:not(.${META_EXPANDED_CLASS}) #model-gridtranscript .container-table table [data-hero-col="user_id"],
${root}:not(.${META_EXPANDED_CLASS}) #model-gridtranscript .container-table table [data-hero-col="created_at"],
${root}:not(.${META_EXPANDED_CLASS}) #model-gridtranscript .container-table table [data-hero-col="updated_at"] {
    display: none !important;
}

${root} .${MAIN_BAR_CLASS} a.create-btn.add {
    height: 34px !important;
    line-height: 34px !important;
    padding: 0 42px 0 18px !important;
    font-size: 12.5px !important;
    border-radius: 17px !important;
}

${root} .${MAIN_BAR_CLASS} a.create-btn.add::after,
${root} .${MAIN_BAR_CLASS} a.create-btn.add::before {
    top: 50% !important;
    transform: translateY(-50%) !important;
}

${root} .gridView {
    margin: 4px 0 6px !important;
    padding: 2px 0 !important;
    min-height: 0 !important;
}

${root} .gridView--info {
    font-size: 12px !important;
    gap: 10px !important;
}

${root} .viewTableWrapper {
    margin-bottom: 10px !important;
}

${table} {
    border-collapse: separate !important;
    border-spacing: 0 !important;
}

${root} .container-table table:not(.fixed) {
    display: table !important;
    table-layout: fixed !important;
    width: max-content !important;
    min-width: 100% !important;
}

${root} .container-table table.fixed {
    max-width: var(${CONTAINER_W_VAR}, 100%) !important;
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
    padding: 6px 5px !important;
    line-height: 1.2 !important;
    font-size: 10.5px !important;
    background-color: #f7f9fc !important;
    white-space: normal !important;
    overflow-wrap: break-word;
    word-break: normal !important;
    height: auto !important;
}

${table} thead tr:first-child th a[data-sort] {
    padding: 2px 16px 2px 0 !important;
    line-height: 1.2 !important;
    font-size: 10.5px !important;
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

${table} tbody tr {
    background-color: #ffffff;
    transition: background-color 0.12s ease;
}

${table} tbody tr:nth-child(even) {
    background-color: #fafbfd;
}

${table} tbody tr td {
    padding: 4px 6px !important;
    line-height: 1.28 !important;
    font-size: 12px !important;
}

${table} tbody tr:hover,
${table} tbody tr:hover td {
    background-color: #eef4ff !important;
}

${table} .empty {
    padding: 8px 12px !important;
    font-size: 12px !important;
    color: #64748b !important;
}

/* Точные ширины столбцов */
${buildColumnWidthRules()}

/* Чекбоксы */
${table} [data-hero-col="selection"] {
    text-align: center !important;
    padding: 4px !important;
}

${table} thead .field-radio::before,
${table} tbody .field-radio::before {
    width: 19px !important;
    height: 19px !important;
    inset: 0 !important;
    margin: auto !important;
}

${table} thead .field-radio::after,
${table} tbody .field-radio::after {
    inset: 0 !important;
    margin: auto !important;
}

/* Выравнивание и особенности колонок */
${table} [data-hero-col="id"],
${table} [data-hero-col="practice_id"],
${table} [data-hero-col="research_work_id"],
${table} [data-hero-col="subject_id"],
${table} [data-hero-col="mark_pct"],
${table} [data-hero-col="rating"],
${table} [data-hero-col="gradebook"],
${table} [data-hero-col="iep"],
${table} [data-hero-col="created_at"],
${table} [data-hero-col="updated_at"],
${table} [data-hero-col="efx"],
${table} [data-hero-col="ects"],
${table} [data-hero-col="credit_count"],
${table} [data-hero-col="transfer_id"],
${table} [data-hero-col="lecture_count"],
${table} [data-hero-col="laboratory_count"],
${table} [data-hero-col="practice_count"],
${table} [data-hero-col="code"],
${table} [data-hero-col="semester_number"],
${table} [data-hero-col="year_of_study"],
${table} [data-hero-col="approve_status"],
${table} [data-hero-col="manual"],
${table} [data-hero-col="count_in_calculation"] {
    text-align: center !important;
}

${table} [data-hero-col="subject_id"] {
    white-space: nowrap !important;
    font-variant-numeric: tabular-nums;
}

${table} [data-hero-col="created_at"],
${table} [data-hero-col="updated_at"],
${table} [data-hero-col="practice_start"],
${table} [data-hero-col="practice_end"] {
    white-space: normal !important;
    line-height: 1.2 !important;
    font-size: 11.5px !important;
    font-variant-numeric: tabular-nums;
}

${table} [data-hero-col="id"],
${table} [data-hero-col="practice_id"],
${table} [data-hero-col="research_work_id"],
${table} [data-hero-col="mark_pct"],
${table} [data-hero-col="rating"],
${table} [data-hero-col="ects"],
${table} [data-hero-col="credit_count"],
${table} [data-hero-col="transfer_id"],
${table} [data-hero-col="lecture_count"],
${table} [data-hero-col="laboratory_count"],
${table} [data-hero-col="practice_count"],
${table} [data-hero-col="efx"],
${table} [data-hero-col="code"] {
    font-variant-numeric: tabular-nums;
}

${table} [data-hero-col="subject_name"],
${table} [data-hero-col="name"],
${table} [data-hero-col="practice"],
${table} [data-hero-col="new_subject_id"] {
    text-align: left !important;
    white-space: normal !important;
    overflow-wrap: break-word;
    font-weight: 500;
}

/* Компактные кнопки «Перейти» в колонках «Журнал» и «ИУПы» */
${mainGridTable} td[data-hero-col="gradebook"] a.create-btn,
${mainGridTable} td[data-hero-col="iep"] a.create-btn {
    height: 26px !important;
    line-height: 26px !important;
    padding: 0 10px 0 26px !important;
    font-size: 11.5px !important;
    border-radius: 13px !important;
    white-space: nowrap !important;
    width: auto !important;
    min-width: 0 !important;
    background-position: 9px center !important;
    background-size: 12px 12px !important;
    margin: 0 auto !important;
}

${mainGridTable} td[data-hero-col="gradebook"] a.create-btn::before,
${mainGridTable} td[data-hero-col="iep"] a.create-btn::before {
    left: 9px !important;
    width: 12px !important;
    height: 12px !important;
    background-size: 12px 12px !important;
}

/* Подсветка только самой ячейки с оценкой < 50% и оформление FX */
${table} td[data-hero-col="mark_pct"],
${table} td[data-hero-col="rating"] {
    font-weight: 600 !important;
}

${table} tbody tr td[data-hero-fail="1"],
${table} tbody tr:nth-child(even) td[data-hero-fail="1"],
${table} tbody tr:hover td[data-hero-fail="1"] {
    background-color: #fff1f2 !important;
    color: #c62828 !important;
    font-weight: 700 !important;
}

${table} tbody td[data-hero-col="efx"][data-hero-zero="1"] {
    opacity: 0.38 !important;
    font-weight: 400 !important;
}

${table} tbody td[data-hero-col="efx"][data-hero-fx-nonzero="1"] {
    color: #c62828 !important;
    font-weight: 700 !important;
}

/* Sticky-закрепление слева при горизонтальном скролле в доп. таблицах */
${extraScrollTable} th[data-hero-col="selection"],
${extraScrollTable} td[data-hero-col="selection"] {
    position: sticky !important;
    left: 0 !important;
    z-index: 20 !important;
}

${extraScrollTable} th[data-hero-sticky2="1"],
${extraScrollTable} td[data-hero-sticky2="1"] {
    position: sticky !important;
    left: var(${STICKY2_LEFT_VAR}, 36px) !important;
    z-index: 20 !important;
    box-shadow: 2px 0 4px -1px rgba(25, 29, 34, 0.1) !important;
}

${extraScrollTable} thead th[data-hero-col="selection"],
${extraScrollTable} thead th[data-hero-sticky2="1"] {
    z-index: 25 !important;
    background-color: #f7f9fc !important;
}

${extraScrollTable} tbody tr td[data-hero-col="selection"],
${extraScrollTable} tbody tr td[data-hero-sticky2="1"] {
    background-color: #ffffff !important;
}

${extraScrollTable} tbody tr:nth-child(even) td[data-hero-col="selection"],
${extraScrollTable} tbody tr:nth-child(even) td[data-hero-sticky2="1"] {
    background-color: #fafbfd !important;
}

${extraScrollTable} tbody tr:hover td[data-hero-col="selection"],
${extraScrollTable} tbody tr:hover td[data-hero-sticky2="1"] {
    background-color: #eef4ff !important;
}

/* =====================================================================
 * БЛОК В: Дополнительные разделы (сетка 2 столбца + аккордеон + кнопка +)
 * ===================================================================== */
${root} .${EXTRA_TOOLBAR_CLASS} {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin: 14px 0 8px;
    padding: 0 2px;
}

${root} .hero-tr-extra-meta {
    display: inline-flex;
    align-items: center;
    gap: 10px;
}

${root} .hero-tr-extra-title {
    font-size: 14px;
    font-weight: 700;
    color: #191d22;
}

${root} .hero-tr-extra-summary {
    font-size: 12px;
    color: #576478;
}

#${TOGGLE_ALL_BTN_ID} {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 28px;
    padding: 0 12px;
    border-radius: 14px;
    border: 1px solid #c5d0de;
    background: #ffffff;
    color: #323945;
    font: 600 11.5px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    white-space: nowrap;
}

#${TOGGLE_ALL_BTN_ID}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

${root} .${EXTRA_GRID_CLASS} {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px 12px !important;
    align-items: start !important;
    margin-bottom: 16px !important;
}

@media (max-width: 960px) {
    ${root} .${EXTRA_GRID_CLASS} {
        grid-template-columns: 1fr !important;
    }
}

${root} .${EXTRA_CARD_CLASS} {
    margin: 0 !important;
    min-width: 0 !important;
    border: 1px solid #d3dbe8;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
}

${root} .${EXTRA_CARD_CLASS} > .content-page-navigations {
    display: none !important;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="1"] {
    grid-column: 1 / -1 !important;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="0"] > .viewTableWrapper {
    display: none !important;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="1"] > .viewTableWrapper {
    margin: 0 !important;
    padding: 0 10px 8px !important;
}

${root} .${ACC_BAR_CLASS} {
    display: flex !important;
    align-items: center !important;
    gap: 6px !important;
    padding: 0 10px 0 0 !important;
    background: #ffffff;
    min-height: 38px;
    box-sizing: border-box;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="1"] > .${ACC_BAR_CLASS} {
    background: #f7f9fc;
    border-bottom: 1px solid #e6ebf2;
}

${root} .${ACC_TOGGLE_CLASS} {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    flex: 1 1 auto !important;
    min-width: 0 !important;
    min-height: 38px !important;
    padding: 6px 8px 6px 12px !important;
    margin: 0 !important;
    border: none !important;
    background: transparent !important;
    color: #191d22 !important;
    font: 600 13px/1.25 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    text-align: left !important;
    cursor: pointer !important;
    box-sizing: border-box !important;
}

${root} .${ACC_BAR_CLASS}:hover {
    background: #f4f7fb;
}

${root} .hero-tr-acc-chevron {
    display: inline-block;
    font-size: 12px;
    color: #64748b;
    transition: transform 0.15s ease;
    flex-shrink: 0;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="1"] .hero-tr-acc-chevron {
    transform: rotate(90deg);
}

${root} .hero-tr-acc-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

${root} .${COUNT_CLASS} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 20px;
    padding: 0 7px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    flex-shrink: 0;
}

${root} .${COUNT_CLASS}.is-empty {
    background: #eef1f5;
    color: #7b8799;
}

${root} .${COUNT_CLASS}.is-filled {
    background: #e3efff;
    color: #1d4f9c;
    border: 1px solid #c3dafc;
}

${root} .${ACC_ADD_CLASS} {
    display: inline-flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 4px !important;
    height: 24px !important;
    min-width: 24px !important;
    padding: 0 6px !important;
    border-radius: 12px !important;
    border: 1px solid #2d67c4 !important;
    background: #eef4ff !important;
    color: #1d4f9c !important;
    font: 700 13px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    text-decoration: none !important;
    flex-shrink: 0 !important;
    transition: background-color 0.15s ease, color 0.15s ease !important;
    box-sizing: border-box !important;
    white-space: nowrap !important;
}

${root} .${ACC_ADD_CLASS}:hover {
    background: #2d67c4 !important;
    color: #ffffff !important;
}

${root} .${ACC_ADD_CLASS} .hero-tr-acc-add-label {
    display: none;
    font-size: 11.5px;
    font-weight: 600;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="1"] .${ACC_ADD_CLASS} {
    padding: 0 10px !important;
}

${root} .${EXTRA_CARD_CLASS}[data-hero-expanded="1"] .${ACC_ADD_CLASS} .hero-tr-acc-add-label {
    display: inline;
}

/* Пагинация компактнее */
${root} .grid-view .pagination {
    margin: 8px 0 4px !important;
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

function findMainTranscriptView() {
    const views = Array.from(document.querySelectorAll('.page-content--wrapper > .transcript-view'));
    return (
        views.find((el) => el.querySelector('table.detail-view, #model-gridtranscript')) ||
        views[1] ||
        null
    );
}

function isElementVisible(el) {
    if (!el) return false;
    return el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
}

function getGridCount(wrapEl) {
    if (!wrapEl) return 0;
    const hasEmptyPlaceholder = !!wrapEl.querySelector(
        'tbody td .empty, tbody .no-information-table-grid'
    );
    if (hasEmptyPlaceholder) return 0;

    const infoCountEl = wrapEl.querySelector('.gridView--info i');
    if (infoCountEl) {
        const parsed = parseInt((infoCountEl.textContent || '').replace(/\D+/g, ''), 10);
        if (Number.isFinite(parsed)) return parsed;
    }

    return wrapEl.querySelectorAll('table:not(.fixed) tbody tr').length;
}

function detectColumnKey(th, sampleTd) {
    if (
        th?.querySelector('input[name="selection_all"], input[type="checkbox"].select-on-check-all') ||
        sampleTd?.querySelector('input[name="selection[]"], input[type="checkbox"]')
    ) {
        return 'selection';
    }

    const sortAttr = th?.querySelector('a[data-sort]')?.getAttribute('data-sort')?.trim() || '';
    const text = (th?.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();

    if (text === 'id') {
        if (sortAttr === 'practice_id') return 'practice_id';
        if (sortAttr === 'research_work_id') return 'research_work_id';
        return 'id';
    }
    if (text === 'id дисциплины') return 'subject_id';
    if (text === 'семестр') return 'semester';
    if (text === 'дисциплина') return 'subject_name';
    if (text === 'дисциплина вне учебного плана') return 'new_subject_id';
    if (text === 'дисциплина пересдачи') return 'netting_subject_id';
    if (text === 'оценка(%)' || text === 'оценка (%)') return 'mark_pct';
    if (text === 'оценка' || text === 'итоговая оценка') return 'rating';
    if (text === 'дополнительный тип оценки') return 'mark_type';
    if (text === 'журнал') return 'gradebook';
    if (text === 'иупы') return 'iep';
    if (text === 'выставил') return 'user_id';
    if (text === 'создано в') return 'created_at';
    if (text === 'обновлено в') return 'updated_at';
    if (text === 'fx') return 'efx';
    if (text === 'название' || text === 'name') return 'name';
    if (text === 'тип') return 'type';
    if (text === 'модуль') return 'module';
    if (text.includes('учитывать в расчетах') || text.includes('учитывать в расчётах')) return 'count_in_calculation';
    if (text === 'ects') return 'ects';
    if (text === 'количество кредитов' || text === 'кредиты kz') return 'credit_count';
    if (text === 'semester number' || text === 'номер семестра') return 'semester_number';
    if (text === 'код' || text === 'шифр') return 'code';
    if (text === 'количество лекций' || text === 'к-во лекций') return 'lecture_count';
    if (text === 'количество лабораторных' || text === 'к-во лабораторных') return 'laboratory_count';
    if (text === 'количество практических' || text === 'к-во практических') return 'practice_count';
    if (text === 'форма оценивания' || text === 'форма итоговой оценки') return 'rating_passed';
    if (text === 'начало практики') return 'practice_start';
    if (text === 'конец практики') return 'practice_end';
    if (text === 'тема дипломной работы') return 'diploma_theme';
    if (text === 'иуп пересдачи') return 'netting_iep_id';
    if (text.startsWith('изменено вручную')) return 'manual';
    if (text === 'посмотреть модуль') return 'view_module';
    if (text === 'посмотреть шаблон модуля') return 'view_module_tpl';
    if (text === 'год обучения') return 'year_of_study';
    if (text.startsWith('свойство итоговых')) return 'type_control';
    if (text === 'модуль перезачета' || text === 'модуль перезачёта') return 'netting_module_id';
    if (text === 'статус изучения') return 'status';
    if (text === 'включить в трансфер') return 'approve_status';
    if (text === 'id трансфера') return 'transfer_id';
    if (text === 'источник имени') return 'name_transfer';
    if (text === 'практика') return 'practice';
    if (text === 'руководитель') return 'employee_id';
    if (text === 'компания') return 'companies_id';
    if (text === 'направление на практику') return 'university_document_id';
    if (text === 'проект') return 'project_id';
    if (text === 'тема') return 'research_work_theme_id';

    if (sortAttr && KNOWN_SORT_MAP.has(sortAttr)) {
        return KNOWN_SORT_MAP.get(sortAttr);
    }

    return 'other';
}

function buildColumnMap(mainTable) {
    const headRow = mainTable.querySelector('thead tr:first-child');
    if (!headRow) return [];
    const ths = Array.from(headRow.children);
    const sampleRow = mainTable.querySelector('tbody tr');
    const sampleTds = sampleRow ? Array.from(sampleRow.children) : [];
    return ths.map((th, i) => detectColumnKey(th, sampleTds[i]));
}

function tagTableCells(table, columnMap, sticky2Idx, isMainBody) {
    let changed = false;

    table.querySelectorAll('thead tr, tbody tr').forEach((tr) => {
        const children = Array.from(tr.children);
        if (
            children.length === 1 &&
            (children[0].querySelector('.empty') || children[0].classList.contains('no-information-table-grid'))
        ) {
            return;
        }

        const inBody = tr.parentElement?.tagName === 'TBODY';

        children.forEach((cell, i) => {
            const colKey = columnMap[i];
            if (!colKey) return;

            if (cell.dataset.heroCol !== colKey) {
                cell.dataset.heroCol = colKey;
                changed = true;
            }

            if (sticky2Idx !== -1 && i === sticky2Idx) {
                if (cell.dataset.heroSticky2 !== '1') {
                    cell.dataset.heroSticky2 = '1';
                    changed = true;
                }
            } else if (cell.dataset.heroSticky2) {
                delete cell.dataset.heroSticky2;
                changed = true;
            }

            if (!isMainBody || !inBody) return;

            if (colKey === 'mark_pct' || colKey === 'rating') {
                const raw = (cell.textContent || '').replace(/\s+/g, ' ').trim();
                const parsed = raw !== '' && /^-?\d+(?:[.,]\d+)?$/.test(raw) ? Number(raw.replace(',', '.')) : NaN;
                const isFail = Number.isFinite(parsed) && parsed < FAIL_MARK_THRESHOLD;
                if (isFail) {
                    if (cell.dataset.heroFail !== '1') {
                        cell.dataset.heroFail = '1';
                        cell.title = 'Оценка ниже 50%';
                        changed = true;
                    }
                } else if (cell.dataset.heroFail) {
                    delete cell.dataset.heroFail;
                    if (cell.title === 'Оценка ниже 50%') cell.removeAttribute('title');
                    changed = true;
                }
            } else if (colKey === 'efx') {
                const raw = (cell.textContent || '').trim();
                const num = raw !== '' && /^\d+$/.test(raw) ? Number(raw) : NaN;
                if (num === 0) {
                    if (cell.dataset.heroZero !== '1') {
                        cell.dataset.heroZero = '1';
                        delete cell.dataset.heroFxNonzero;
                        changed = true;
                    }
                } else if (Number.isFinite(num) && num > 0) {
                    if (cell.dataset.heroFxNonzero !== '1') {
                        cell.dataset.heroFxNonzero = '1';
                        delete cell.dataset.heroZero;
                        changed = true;
                    }
                } else if (cell.dataset.heroZero || cell.dataset.heroFxNonzero) {
                    delete cell.dataset.heroZero;
                    delete cell.dataset.heroFxNonzero;
                    changed = true;
                }
            }
        });
    });

    return changed;
}

function syncContainerWidth(container) {
    if (!container) return;
    const w = container.clientWidth;
    if (w > 0) {
        const px = `${w}px`;
        if (container.style.getPropertyValue(CONTAINER_W_VAR) !== px) {
            container.style.setProperty(CONTAINER_W_VAR, px);
        }
    }
}

function enhanceDetailCard(view) {
    const tbody = view.querySelector(':scope > .viewTableWrapper > table.detail-view > tbody');
    if (!tbody) return { rowsCount: 0, halfRows: 0 };

    const rows = Array.from(tbody.querySelectorAll(':scope > tr'));
    const half = Math.ceil(rows.length / 2);

    if (tbody.style.getPropertyValue(HALF_ROWS_VAR) !== String(half)) {
        tbody.style.setProperty(HALF_ROWS_VAR, String(half));
    }

    rows.forEach((tr, idx) => {
        const col = idx < half ? 'left' : 'right';
        if (tr.dataset.heroTrCol !== col) tr.dataset.heroTrCol = col;

        const isFirst = idx === 0 || idx === half;
        if (isFirst) {
            if (tr.dataset.heroTrFirst !== '1') tr.dataset.heroTrFirst = '1';
        } else if (tr.dataset.heroTrFirst) {
            delete tr.dataset.heroTrFirst;
        }

        const isLast = idx === half - 1 || idx === rows.length - 1;
        if (isLast) {
            if (tr.dataset.heroTrLast !== '1') tr.dataset.heroTrLast = '1';
        } else if (tr.dataset.heroTrLast) {
            delete tr.dataset.heroTrLast;
        }

        const th = tr.querySelector(':scope > th');
        const td = tr.querySelector(':scope > td');
        if (!th || !td) return;

        const label = (th.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const rawText = (td.textContent || '').replace(/\s+/g, ' ').trim();
        const lowerText = rawText.toLowerCase();

        if (label === 'gpa') {
            td.classList.add('hero-tr-cell-gpa');
        } else if (label.includes('красный диплом')) {
            td.classList.add('hero-tr-cell-honors');
            if (!td.querySelector('.hero-tr-honors-badge') && !td.querySelector('a, input, button')) {
                const badge = document.createElement('span');
                const isNo = lowerText === 'нет' || lowerText === 'жоқ' || lowerText === 'no' || lowerText === '' || lowerText === '-';
                badge.className = `hero-tr-honors-badge ${isNo ? 'is-no' : 'is-yes'}`;
                badge.textContent = rawText;
                td.textContent = '';
                td.appendChild(badge);
            }
        }
    });

    return { rowsCount: rows.length, halfRows: half };
}

function enhanceMainTable(view, metaState) {
    const gridEl = view.querySelector('#model-gridtranscript');
    if (!gridEl) return false;

    const wrap = gridEl.closest('.viewTableWrapper');
    const mainBar = wrap?.previousElementSibling;
    const count = getGridCount(wrap);

    if (mainBar && mainBar.classList.contains('content-page-navigations')) {
        mainBar.classList.add(MAIN_BAR_CLASS);
        let header = mainBar.querySelector(`.${MAIN_HEADER_CLASS}`);
        if (!header) {
            header = document.createElement('div');
            header.className = MAIN_HEADER_CLASS;
            const title = document.createElement('span');
            title.className = 'hero-tr-main-title';
            title.textContent = 'Оценки транскрипта';
            const badge = document.createElement('span');
            badge.className = COUNT_CLASS;
            header.appendChild(title);
            header.appendChild(badge);
            mainBar.prepend(header);
        }
        const badge = header.querySelector(`.${COUNT_CLASS}`);
        if (badge) {
            const nextText = String(count);
            if (badge.textContent !== nextText) badge.textContent = nextText;
            badge.classList.toggle('is-filled', count > 0);
            badge.classList.toggle('is-empty', count === 0);
        }

        let metaBtn = document.getElementById(META_TOGGLE_BTN_ID);
        if (!metaBtn) {
            metaBtn = document.createElement('button');
            metaBtn.type = 'button';
            metaBtn.id = META_TOGGLE_BTN_ID;
            metaBtn.addEventListener('click', () => {
                metaState.onToggle();
            });
            header.appendChild(metaBtn);
        }
        metaState.updateButton(metaBtn);
    }

    const container = gridEl.querySelector('.container-table');
    const mainTable = gridEl.querySelector('.container-table table:not(.fixed)');
    if (!mainTable) return false;

    const columnMap = buildColumnMap(mainTable);
    let changed = tagTableCells(mainTable, columnMap, -1, true);

    const fixedTable = gridEl.querySelector('.container-table table.fixed');
    if (fixedTable && tagTableCells(fixedTable, columnMap, -1, false)) {
        changed = true;
    }

    syncContainerWidth(container);
    return changed;
}

function updateStickyOffsetsForExtraCard(card) {
    const container = card.querySelector('.container-table');
    const mainTable = card.querySelector('.container-table table:not(.fixed)');
    if (!container || !mainTable) return false;

    let changed = false;
    const hasHScroll = container.clientWidth > 0 && container.scrollWidth > container.clientWidth + 2;
    if (hasHScroll !== container.classList.contains(HSCROLL_CLASS)) {
        container.classList.toggle(HSCROLL_CLASS, hasHScroll);
        changed = true;
    }

    const headRow = mainTable.querySelector('thead tr:first-child');
    if (!headRow) return changed;

    const columnMap = buildColumnMap(mainTable);
    const selIdx = columnMap.indexOf('selection');
    const selVisible = selIdx !== -1 && isElementVisible(headRow.children[selIdx]);
    const sticky2Left = selVisible ? `${EXTRA_COLUMN_SPECS.selection.w}px` : '0px';
    if (container.style.getPropertyValue(STICKY2_LEFT_VAR) !== sticky2Left) {
        container.style.setProperty(STICKY2_LEFT_VAR, sticky2Left);
        changed = true;
    }
    return changed;
}

function findSticky2Index(columnMap, headRow) {
    const candidates = ['subject_id', 'name', 'subject_name', 'practice', 'new_subject_id'];
    for (const key of candidates) {
        const idx = columnMap.indexOf(key);
        if (idx !== -1 && isElementVisible(headRow?.children[idx])) {
            return idx;
        }
    }
    return -1;
}

function updateExtraToolbar(view, cards) {
    const filledCount = cards.filter((c) => getGridCount(c.wrap) > 0).length;
    const summaryEl = view.querySelector(`.${EXTRA_TOOLBAR_CLASS} .hero-tr-extra-summary`);
    if (summaryEl) {
        const nextText = `Заполнено: ${filledCount} из ${cards.length}`;
        if (summaryEl.textContent !== nextText) summaryEl.textContent = nextText;
    }

    const btn = document.getElementById(TOGGLE_ALL_BTN_ID);
    if (btn) {
        const hasCollapsed = cards.some((c) => c.el.dataset.heroExpanded !== '1');
        btn.textContent = hasCollapsed ? 'Развернуть все' : 'Свернуть пустые';
        btn.dataset.heroMode = hasCollapsed ? 'expand' : 'collapse';
    }
}

function syncAllContainers(view) {
    view.querySelectorAll('.container-table').forEach((container) => {
        syncContainerWidth(container);
    });
    view.querySelectorAll(`.${EXTRA_CARD_CLASS}`).forEach((card) => {
        updateStickyOffsetsForExtraCard(card);
    });
}

function enhanceExtraSections(view) {
    let grid = view.querySelector(`:scope > .${EXTRA_GRID_CLASS}`);

    if (!grid) {
        const mainGridWrap = view.querySelector('#model-gridtranscript')?.closest('.viewTableWrapper');
        const directChildren = Array.from(view.children);
        const startIdx = mainGridWrap ? directChildren.indexOf(mainGridWrap) + 1 : 0;

        const pairs = [];
        for (let i = startIdx; i < directChildren.length; i++) {
            const cur = directChildren[i];
            const next = directChildren[i + 1];
            if (
                cur?.classList.contains('content-page-navigations') &&
                cur.querySelector('h3') &&
                next?.classList.contains('viewTableWrapper') &&
                next.querySelector('[id^="model-grid"]')
            ) {
                pairs.push({ navBar: cur, wrap: next });
                i++;
            }
        }

        if (pairs.length === 0) return { sections: [], changed: false };

        const toolbar = document.createElement('div');
        toolbar.className = EXTRA_TOOLBAR_CLASS;
        toolbar.innerHTML = `
            <div class="hero-tr-extra-meta">
                <span class="hero-tr-extra-title">Дополнительные разделы</span>
                <span class="hero-tr-extra-summary"></span>
            </div>
            <button type="button" id="${TOGGLE_ALL_BTN_ID}">Развернуть все</button>
        `;

        grid = document.createElement('div');
        grid.className = EXTRA_GRID_CLASS;

        view.insertBefore(toolbar, pairs[0].navBar);
        view.insertBefore(grid, pairs[0].navBar);

        pairs.forEach(({ navBar, wrap }) => {
            const card = document.createElement('div');
            card.className = EXTRA_CARD_CLASS;
            const gridId = wrap.querySelector('[id^="model-grid"]')?.id || '';
            if (gridId) card.dataset.heroGridId = gridId;
            card.appendChild(navBar);
            card.appendChild(wrap);
            grid.appendChild(card);
        });
    }

    const cards = Array.from(grid.querySelectorAll(`:scope > .${EXTRA_CARD_CLASS}`)).map((el) => ({
        el,
        navBar: el.querySelector(':scope > .content-page-navigations'),
        wrap: el.querySelector(':scope > .viewTableWrapper'),
    }));

    let changed = false;

    cards.forEach((cardObj) => {
        const { el, navBar, wrap } = cardObj;
        const count = getGridCount(wrap);
        const titleText = (navBar?.querySelector('h3')?.textContent || el.dataset.heroGridId || '')
            .replace(/\s+/g, ' ')
            .trim();
        const addLink = navBar?.querySelector('a.create-btn.add');

        let accBar = el.querySelector(`:scope > .${ACC_BAR_CLASS}`);
        if (!accBar) {
            accBar = document.createElement('div');
            accBar.className = ACC_BAR_CLASS;

            const toggleBtn = document.createElement('button');
            toggleBtn.type = 'button';
            toggleBtn.className = ACC_TOGGLE_CLASS;

            const chevron = document.createElement('span');
            chevron.className = 'hero-tr-acc-chevron';
            chevron.setAttribute('aria-hidden', 'true');
            chevron.textContent = '▸';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'hero-tr-acc-title';
            titleSpan.textContent = titleText;

            const countSpan = document.createElement('span');
            countSpan.className = COUNT_CLASS;

            toggleBtn.appendChild(chevron);
            toggleBtn.appendChild(titleSpan);
            toggleBtn.appendChild(countSpan);

            toggleBtn.addEventListener('click', () => {
                const nextExpanded = el.dataset.heroExpanded === '1' ? '0' : '1';
                el.dataset.heroExpanded = nextExpanded;
                el.dataset.heroUserToggled = '1';
                toggleBtn.setAttribute('aria-expanded', String(nextExpanded === '1'));
                updateExtraToolbar(view, cards);
                requestAnimationFrame(() => {
                    syncAllContainers(view);
                    dispatchResizeSync();
                });
            });

            accBar.appendChild(toggleBtn);

            if (addLink) {
                const addText = (addLink.textContent || 'Добавить').replace(/\s+/g, ' ').trim();
                const quickAdd = document.createElement('a');
                quickAdd.className = ACC_ADD_CLASS;
                quickAdd.href = addLink.getAttribute('href') || '#';
                quickAdd.title = addText;
                quickAdd.setAttribute('aria-label', addText);

                const plusSpan = document.createElement('span');
                plusSpan.textContent = '+';
                const labelSpan = document.createElement('span');
                labelSpan.className = 'hero-tr-acc-add-label';
                labelSpan.textContent = addText;

                quickAdd.appendChild(plusSpan);
                quickAdd.appendChild(labelSpan);
                accBar.appendChild(quickAdd);
            }

            el.prepend(accBar);
            changed = true;
        }

        const countSpan = accBar.querySelector(`.${COUNT_CLASS}`);
        if (countSpan) {
            const nextText = String(count);
            if (countSpan.textContent !== nextText) countSpan.textContent = nextText;
            countSpan.classList.toggle('is-filled', count > 0);
            countSpan.classList.toggle('is-empty', count === 0);
        }

        if (el.dataset.heroUserToggled !== '1') {
            const autoExpanded = count > 0 ? '1' : '0';
            if (el.dataset.heroExpanded !== autoExpanded) {
                el.dataset.heroExpanded = autoExpanded;
                changed = true;
            }
        }

        const toggleBtn = accBar.querySelector(`.${ACC_TOGGLE_CLASS}`);
        if (toggleBtn) toggleBtn.setAttribute('aria-expanded', String(el.dataset.heroExpanded === '1'));

        const mainTable = wrap?.querySelector('.container-table table:not(.fixed)');
        if (mainTable) {
            const columnMap = buildColumnMap(mainTable);
            const headRow = mainTable.querySelector('thead tr:first-child');
            const sticky2Idx = findSticky2Index(columnMap, headRow);
            if (tagTableCells(mainTable, columnMap, sticky2Idx, true)) {
                changed = true;
            }
            const fixedTable = wrap.querySelector('.container-table table.fixed');
            if (fixedTable && tagTableCells(fixedTable, columnMap, sticky2Idx, false)) {
                changed = true;
            }
            syncContainerWidth(wrap.querySelector('.container-table'));
            if (updateStickyOffsetsForExtraCard(el)) {
                changed = true;
            }
        }
    });

    const toggleAllBtn = document.getElementById(TOGGLE_ALL_BTN_ID);
    if (toggleAllBtn && !toggleAllBtn.dataset.heroBound) {
        toggleAllBtn.dataset.heroBound = '1';
        toggleAllBtn.addEventListener('click', () => {
            const expand = toggleAllBtn.dataset.heroMode !== 'collapse';
            cards.forEach(({ el, wrap }) => {
                const count = getGridCount(wrap);
                const next = expand || count > 0 ? '1' : '0';
                el.dataset.heroExpanded = next;
                el.dataset.heroUserToggled = '1';
                const btn = el.querySelector(`.${ACC_TOGGLE_CLASS}`);
                if (btn) btn.setAttribute('aria-expanded', String(next === '1'));
            });
            updateExtraToolbar(view, cards);
            requestAnimationFrame(() => {
                syncAllContainers(view);
                dispatchResizeSync();
            });
        });
    }

    updateExtraToolbar(view, cards);

    return {
        sections: cards.map(({ el, wrap }) => ({
            gridId: el.dataset.heroGridId || '',
            count: getGridCount(wrap),
            expanded: el.dataset.heroExpanded === '1',
        })),
        changed,
    };
}

export function initTranscriptCompact(path) {
    if (!TRANSCRIPT_PATH_RE.test(path)) return false;

    addStyle(buildStyles());

    let compact = isCompactEnabled();
    let metaExpanded = false;
    let observer = null;
    let rafId = 0;
    let lastDetailInfo = { rowsCount: 0, halfRows: 0 };
    let lastExtraSections = [];

    function updateMetaButton(btn) {
        if (!btn) return;
        btn.classList.toggle('is-active', metaExpanded);
        btn.setAttribute('aria-expanded', String(metaExpanded));
        btn.textContent = metaExpanded ? '▾ Выставил / Даты' : '▸ Выставил / Даты';
        btn.title = metaExpanded
            ? 'Свернуть столбцы «Выставил», «Создано в», «Обновлено в»'
            : 'Показать столбцы «Выставил», «Создано в», «Обновлено в»';
    }

    function applyMetaMode(view) {
        view.classList.toggle(META_EXPANDED_CLASS, metaExpanded);
        updateMetaButton(document.getElementById(META_TOGGLE_BTN_ID));
    }

    const metaState = {
        updateButton: updateMetaButton,
        onToggle() {
            const view = findMainTranscriptView();
            if (!view) return;
            metaExpanded = !metaExpanded;
            applyMetaMode(view);
            requestAnimationFrame(() => {
                syncAllContainers(view);
                dispatchResizeSync();
            });
        },
    };

    function updateToggleButton(btn) {
        btn.classList.toggle('is-active', compact);
        btn.setAttribute('aria-pressed', String(compact));
        btn.textContent = compact ? 'Компактный вид: ВКЛ' : 'Компактный вид: ВЫКЛ';
        btn.title = compact
            ? 'Переключить на стандартный вид транскрипта'
            : 'Включить компактный вид транскрипта';
    }

    function applyMode(view) {
        view.classList.toggle(COMPACT_CLASS, compact);
        const btn = document.getElementById(BTN_ID);
        if (btn) updateToggleButton(btn);
    }

    function ensureToggleButton(view) {
        const actionBar = view.querySelector('.content-page-navigations .action-select-wrapper')?.closest('.content-page-navigations');
        if (!actionBar) return;

        actionBar.classList.add(ACTION_BAR_CLASS);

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
            requestAnimationFrame(() => {
                syncAllContainers(view);
                dispatchResizeSync();
            });
        });

        actionBar.prepend(btn);
    }

    function refresh(view, forceSync = false) {
        ensureToggleButton(view);
        applyMode(view);
        applyMetaMode(view);
        lastDetailInfo = enhanceDetailCard(view);
        const mainChanged = enhanceMainTable(view, metaState);
        const extraResult = enhanceExtraSections(view);
        lastExtraSections = extraResult.sections;

        if (mainChanged || extraResult.changed || forceSync) {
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

    waitForElement('.transcript-view table.detail-view', () => {
        const view = findMainTranscriptView();
        if (!view) return;

        refresh(view, true);

        window.addEventListener('resize', () => {
            syncAllContainers(view);
        });

        if (observer) observer.disconnect();
        observer = new MutationObserver(() => {
            scheduleRefresh(view);
        });
        observer.observe(view, { childList: true, subtree: true });
    });

    registerDebugState('transcriptView', () => {
        const view = findMainTranscriptView();
        const detailWrap = view?.querySelector(':scope > .viewTableWrapper');
        const mainCont = view?.querySelector('#model-gridtranscript .container-table');
        return {
            compact,
            metaExpanded,
            detailHeight: detailWrap ? Math.round(detailWrap.getBoundingClientRect().height) : null,
            detailRowsCount: lastDetailInfo.rowsCount,
            detailHalfRows: lastDetailInfo.halfRows,
            mainGridScrollWidth: mainCont ? mainCont.scrollWidth : null,
            mainGridClientWidth: mainCont ? mainCont.clientWidth : null,
            extraSections: lastExtraSections,
        };
    });

    return true;
}
