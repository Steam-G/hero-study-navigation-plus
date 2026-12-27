import { registerDebugState } from '../utils/debug.js';
import { waitForElement } from '../utils/dom.js';
import { addStyle } from '../utils/gm.js';

const STORAGE_KEY = 'hero-study-iup-compact';
const COMPACT_CLASS = 'hero-iup-compact';
const TOOLBAR_CLASS = 'hero-iup-toolbar';
const BTN_ID = 'hero-iup-compact-toggle';
const TOGGLE_ALL_BTN_ID = 'hero-iup-toggle-all-extra';
const MAIN_HEADER_CLASS = 'hero-iup-main-header';
const EXTRA_TOOLBAR_CLASS = 'hero-iup-extra-toolbar';
const EXTRA_GRID_CLASS = 'hero-iup-extra-grid';
const ACC_HEADER_CLASS = 'hero-iup-acc-header';
const ACC_COUNT_CLASS = 'hero-iup-acc-count';
const HSCROLL_CLASS = 'hero-iup-has-hscroll';

const HALF_ROWS_VAR = '--hero-iup-half-rows';
const CONTAINER_W_VAR = '--hero-iup-container-w';
const ID_LEFT_VAR = '--hero-iup-id-left';
const NAME_LEFT_VAR = '--hero-iup-name-left';

const IUP_PATH_RE = /\/individual-education-plan\/(?:view(?:-[a-z-]+)?|\d+)(?:\/|$)/i;

const EXTRA_SECTION_CLASSES = [
    'subjectModule',
    'practice',
    'research_work',
    'dimploma_work',
    'complex_exam',
    'transfer',
    'transferWep',
];

const SUBJECT_COLUMN_SPECS = {
    selection: { w: 36, fixed: true },
    id: { w: 56, fixed: true },
    subject_id: { w: 72, fixed: true },
    name: { w: 196, fixed: false },
    original_wep_subject: { w: 190, fixed: false },
    code: { w: 74, fixed: true },
    load: { w: 92, fixed: true },
    rating_passed: { w: 124, fixed: false },
    is_learning_continued: { w: 94, fixed: true },
    language_department_id: { w: 102, fixed: true },
    subject_module_id: { w: 136, fixed: false },
    lecture: { w: 248, fixed: false },
    stream: { w: 230, fixed: false },
    hideTranscript: { w: 92, fixed: true },
    lecture_count: { w: 86, fixed: true },
    practice_count: { w: 86, fixed: true },
    laboratory_count: { w: 100, fixed: true },
};

const EXTRA_COMMON_WIDTHS = {
    selection: { w: 38, fixed: true },
    id: { w: 66, fixed: true },
    name: { w: 220, fixed: false },
    rating: { w: 96, fixed: true },
    rating_passed: { w: 130, fixed: false },
    learner_id: { w: 200, fixed: false },
    employee_id: { w: 210, fixed: false },
    status: { w: 120, fixed: true },
    semester_id: { w: 120, fixed: true },
    subject_id: { w: 200, fixed: false },
    approve_status: { w: 112, fixed: true },
    code: { w: 90, fixed: true },
};

const EXTRA_SECTION_WIDTHS = {
    subjectModule: {
        join_rd: { w: 105, fixed: true },
        join_intermediate_control: { w: 135, fixed: true },
        count_intermediate_control: { w: 120, fixed: true },
        type_intermediate_control: { w: 135, fixed: false },
        join_control: { w: 125, fixed: true },
        count_control: { w: 115, fixed: true },
        type_control: { w: 130, fixed: false },
    },
    practice: {
        practice_id: { w: 200, fixed: false },
        companies_id: { w: 190, fixed: false },
        university_document_id: { w: 220, fixed: false },
    },
    research_work: {
        research_work_theme_id: { w: 240, fixed: false },
        project_id: { w: 180, fixed: false },
    },
    dimploma_work: {
        diploma_theme_id: { w: 240, fixed: false },
        decree_number: { w: 105, fixed: true },
        decree_date: { w: 105, fixed: true },
        decree_id: { w: 130, fixed: false },
    },
    complex_exam: {
        complex_exam_id: { w: 260, fixed: false },
        number: { w: 110, fixed: true },
        date: { w: 110, fixed: true },
    },
    transfer: {
        ects: { w: 72, fixed: true },
        credit_count: { w: 86, fixed: true },
    },
    transferWep: {
        new_subject_id: { w: 260, fixed: false },
    },
};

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
    const root = `.individual-education-plan-view.${COMPACT_CLASS}`;
    const subjectScope = `${root} .subject-index .container-table table`;
    const rules = Object.entries(SUBJECT_COLUMN_SPECS).map(([col, spec]) =>
        buildWidthRule(subjectScope, col, spec)
    );

    rules.push(`
${subjectScope} [data-hero-col="other"] {
    width: 120px !important;
    min-width: 80px !important;
}`);

    const extraScope = `${root} .${EXTRA_GRID_CLASS} .container-table table`;
    Object.entries(EXTRA_COMMON_WIDTHS).forEach(([col, spec]) => {
        rules.push(buildWidthRule(extraScope, col, spec));
    });

    Object.entries(EXTRA_SECTION_WIDTHS).forEach(([secClass, colMap]) => {
        const secScope = `${root} .${secClass} .container-table table`;
        Object.entries(colMap).forEach(([col, spec]) => {
            rules.push(buildWidthRule(secScope, col, spec));
        });
    });

    rules.push(`
${extraScope} [data-hero-col="other"] {
    width: 120px !important;
    min-width: 80px !important;
}`);

    return rules.join('\n');
}

function buildStyles() {
    const root = `.individual-education-plan-view.${COMPACT_CLASS}`;
    const table = `${root} .container-table table`;
    const mainTable = `${root} .container-table table:not(.fixed)`;
    const subjTable = `${root} .subject-index .container-table table`;
    const subjScrollTable = `${root} .subject-index .container-table.${HSCROLL_CLASS} table`;

    return `
/* Кнопка переключения компактного вида (видна в обоих режимах) */
.individual-education-plan-view .content-page-navigations .nav-btn-group.${TOOLBAR_CLASS} {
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

/* Вспомогательные заголовки и обёртки скрыты при выключенном компактном режиме */
.individual-education-plan-view:not(.${COMPACT_CLASS}) .${MAIN_HEADER_CLASS},
.individual-education-plan-view:not(.${COMPACT_CLASS}) .${EXTRA_TOOLBAR_CLASS},
.individual-education-plan-view:not(.${COMPACT_CLASS}) .${ACC_HEADER_CLASS} {
    display: none !important;
}

.individual-education-plan-view:not(.${COMPACT_CLASS}) .${EXTRA_GRID_CLASS} {
    display: block !important;
}

/* Компактная верхняя шапка страницы */
${root} .content-page-navigations {
    margin-bottom: 10px !important;
    padding-bottom: 6px !important;
}

/* =====================================================================
 * БЛОК А: Основная информация (2 столбца 57% / 43%, компактные строки)
 * ===================================================================== */
${root} .viewTableWrapper {
    margin-bottom: 14px !important;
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
    grid-template-columns: minmax(0, 1.32fr) minmax(0, 1fr) !important;
    grid-auto-flow: column !important;
    grid-template-rows: repeat(var(${HALF_ROWS_VAR}, 9), auto) !important;
    width: 100% !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr {
    min-height: 28px !important;
    box-sizing: border-box !important;
    border-top: none !important;
    border-bottom: 1px solid #e6ebf2 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="left"] {
    grid-template-columns: 170px minmax(0, 1fr) !important;
    border-left: 1px solid #d3dbe8 !important;
    border-right: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="right"] {
    grid-template-columns: 162px minmax(0, 1fr) !important;
    border-left: none !important;
    border-right: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-first="1"] {
    border-top: 1px solid #d3dbe8 !important;
}

${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-last="1"] {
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

/* Смысловые акценты в карточке основной информации */
${root} .hero-iup-status-badge {
    display: inline-flex;
    align-items: center;
    padding: 1px 8px;
    border-radius: 10px;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.35;
    width: fit-content;
}

${root} .hero-iup-status-badge.is-active {
    background: #e6f4ea;
    color: #137333;
    border: 1px solid #b7dfc2;
}

${root} .hero-iup-status-badge.is-muted {
    background: #eef1f5;
    color: #576478;
    border: 1px solid #d3dbe8;
}

${root} .hero-iup-sign-no {
    color: #7b8799 !important;
}

${root} .hero-iup-sign-yes {
    color: #137333 !important;
    font-weight: 600 !important;
}

${root} .hero-iup-cell-credits {
    color: #1d4f9c !important;
    font-weight: 700 !important;
    font-variant-numeric: tabular-nums;
}

@media (max-width: 1100px) {
    ${root} .viewTableWrapper:not(.active) > table.detail-view > tbody {
        grid-template-columns: 1fr !important;
        grid-auto-flow: row !important;
        grid-template-rows: none !important;
    }

    ${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="right"] {
        border-left: 1px solid #d3dbe8 !important;
    }

    ${root} .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="right"][data-hero-iup-first="1"] {
        border-top: none !important;
    }
}

/* =====================================================================
 * БЛОК Б: Таблица «Дисциплины» и общие компактные стили таблиц ИУП
 * ===================================================================== */
${root} .${MAIN_HEADER_CLASS} {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 4px 0 6px;
    padding: 0 2px;
}

${root} .${MAIN_HEADER_CLASS} .hero-iup-main-title {
    font-size: 16px;
    font-weight: 700;
    color: #191d22;
    line-height: 1.25;
}

${root} .${MAIN_HEADER_CLASS} .${ACC_COUNT_CLASS} {
    font-size: 11.5px;
}

${root} .subject-index .gridView,
${root} .${EXTRA_GRID_CLASS} .gridView {
    margin: 4px 0 6px !important;
    padding: 2px 0 !important;
    min-height: 0 !important;
}

${root} .subject-index .gridView--info,
${root} .${EXTRA_GRID_CLASS} .gridView--info {
    font-size: 12px !important;
    gap: 10px !important;
}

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

${table} tbody tr {
    background-color: #ffffff;
    transition: background-color 0.12s ease;
}

${table} tbody tr:nth-child(even) {
    background-color: #fafbfd;
}

${table} tbody tr td {
    padding: 5px 7px !important;
    line-height: 1.3 !important;
    font-size: 12px !important;
    overflow: visible !important;
}

${table} tbody tr:hover,
${table} tbody tr:hover td {
    background-color: #eef4ff !important;
}

/* Точные ширины столбцов */
${buildColumnWidthRules()}

/* Выравнивание и читаемость внутри «Дисциплины» */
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

${subjTable} [data-hero-col="id"],
${subjTable} [data-hero-col="subject_id"],
${subjTable} [data-hero-col="code"],
${subjTable} [data-hero-col="hideTranscript"],
${subjTable} [data-hero-col="lecture_count"],
${subjTable} [data-hero-col="practice_count"],
${subjTable} [data-hero-col="laboratory_count"],
${subjTable} [data-hero-col="is_learning_continued"],
${subjTable} [data-hero-col="load"] {
    text-align: center !important;
}

${subjTable} [data-hero-col="code"] {
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    white-space: nowrap !important;
}

${subjTable} [data-hero-col="id"],
${subjTable} [data-hero-col="subject_id"] {
    font-variant-numeric: tabular-nums;
}

${subjTable} [data-hero-col="name"] {
    text-align: left !important;
    white-space: normal !important;
    overflow-wrap: break-word;
    word-break: normal !important;
    font-weight: 500;
}

${subjTable} [data-hero-col="lecture"] .pps-list {
    line-height: 1.35 !important;
    margin: 1px 0 !important;
    font-size: 11.5px !important;
}

${subjTable} [data-hero-col="lecture"] .pps-type {
    color: #64748b !important;
    font-size: 11px !important;
    font-weight: 500 !important;
}

${subjTable} [data-hero-col="stream"] > div {
    margin: 2px 0 !important;
    line-height: 1.3 !important;
}

${subjTable} [data-hero-col="stream"] a {
    font-size: 11.5px !important;
    line-height: 1.3 !important;
}

${subjTable} td[data-hero-col="lecture_count"],
${subjTable} td[data-hero-col="practice_count"],
${subjTable} td[data-hero-col="laboratory_count"] {
    font-variant-numeric: tabular-nums;
    font-weight: 600 !important;
}

${subjTable} td[data-hero-zero="1"] {
    opacity: 0.38 !important;
    font-weight: 400 !important;
}

${subjTable} td[data-hero-col="load"] a.create-btn {
    height: 28px !important;
    line-height: 28px !important;
    padding: 0 11px 0 28px !important;
    font-size: 11.5px !important;
    border-radius: 14px !important;
    white-space: nowrap !important;
    width: auto !important;
    min-width: 0 !important;
    background-position: 10px center !important;
    background-size: 13px 13px !important;
}

${subjTable} td[data-hero-col="load"] a.create-btn::before {
    left: 10px !important;
    width: 13px !important;
    height: 13px !important;
    background-size: 13px 13px !important;
}

${subjTable} .kv-editable-value {
    font-size: 12px !important;
    line-height: 1.25 !important;
    white-space: normal !important;
    text-align: inherit !important;
}

/* Sticky-закрепление слева при горизонтальном скролле в «Дисциплины» */
${subjScrollTable} th[data-hero-col="selection"],
${subjScrollTable} td[data-hero-col="selection"] {
    position: sticky !important;
    left: 0 !important;
    z-index: 20 !important;
}

${subjScrollTable} th[data-hero-col="id"],
${subjScrollTable} td[data-hero-col="id"] {
    position: sticky !important;
    left: var(${ID_LEFT_VAR}, 38px) !important;
    z-index: 20 !important;
}

${subjScrollTable} th[data-hero-col="name"],
${subjScrollTable} td[data-hero-col="name"] {
    position: sticky !important;
    left: var(${NAME_LEFT_VAR}, 104px) !important;
    z-index: 20 !important;
    box-shadow: 2px 0 4px -1px rgba(25, 29, 34, 0.1) !important;
}

${subjScrollTable} thead th[data-hero-col="selection"],
${subjScrollTable} thead th[data-hero-col="id"],
${subjScrollTable} thead th[data-hero-col="name"] {
    z-index: 25 !important;
    background-color: #f7f9fc !important;
}

${subjScrollTable} tbody tr td[data-hero-col="selection"],
${subjScrollTable} tbody tr td[data-hero-col="id"],
${subjScrollTable} tbody tr td[data-hero-col="name"] {
    background-color: #ffffff !important;
}

${subjScrollTable} tbody tr:nth-child(even) td[data-hero-col="selection"],
${subjScrollTable} tbody tr:nth-child(even) td[data-hero-col="id"],
${subjScrollTable} tbody tr:nth-child(even) td[data-hero-col="name"] {
    background-color: #fafbfd !important;
}

${subjScrollTable} tbody tr:hover td[data-hero-col="selection"],
${subjScrollTable} tbody tr:hover td[data-hero-col="id"],
${subjScrollTable} tbody tr:hover td[data-hero-col="name"] {
    background-color: #eef4ff !important;
}

/* =====================================================================
 * БЛОК В: Дополнительные 7 разделов (сетка 2 колонки + аккордеон)
 * ===================================================================== */
${root} .${EXTRA_TOOLBAR_CLASS} {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin: 16px 0 8px;
    padding: 0 2px;
}

${root} .${EXTRA_TOOLBAR_CLASS} .hero-iup-extra-meta {
    display: inline-flex;
    align-items: center;
    gap: 10px;
}

${root} .${EXTRA_TOOLBAR_CLASS} .hero-iup-extra-title {
    font-size: 14px;
    font-weight: 700;
    color: #191d22;
}

${root} .${EXTRA_TOOLBAR_CLASS} .hero-iup-extra-summary {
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

${root} .${EXTRA_GRID_CLASS} > div {
    margin: 0 !important;
    min-width: 0 !important;
    border: 1px solid #d3dbe8;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
}

${root} .${EXTRA_GRID_CLASS} > div > h1,
${root} .${EXTRA_GRID_CLASS} > div > .content-page-navigations h1 {
    display: none !important;
}

${root} .${EXTRA_GRID_CLASS} > div > .content-page-navigations:has(.nav-btn-group:empty) {
    display: none !important;
}

${root} .${EXTRA_GRID_CLASS} > div[data-hero-expanded="1"] {
    grid-column: 1 / -1 !important;
}

${root} .${EXTRA_GRID_CLASS} > div[data-hero-expanded="0"] > :not(.${ACC_HEADER_CLASS}) {
    display: none !important;
}

${root} .${EXTRA_GRID_CLASS} > div[data-hero-expanded="1"] > :not(.${ACC_HEADER_CLASS}) {
    padding-left: 10px !important;
    padding-right: 10px !important;
}

${root} .${EXTRA_GRID_CLASS} > div[data-hero-expanded="1"] > :last-child {
    padding-bottom: 10px !important;
}

${root} .${ACC_HEADER_CLASS} {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    width: 100% !important;
    min-height: 38px !important;
    padding: 6px 12px !important;
    margin: 0 !important;
    border: none !important;
    background: #ffffff !important;
    color: #191d22 !important;
    font: 600 13px/1.25 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif !important;
    text-align: left !important;
    cursor: pointer !important;
    transition: background-color 0.15s ease !important;
    box-sizing: border-box !important;
}

${root} .${ACC_HEADER_CLASS}:hover {
    background: #f4f7fb !important;
}

${root} .${EXTRA_GRID_CLASS} > div[data-hero-expanded="1"] > .${ACC_HEADER_CLASS} {
    background: #f7f9fc !important;
    border-bottom: 1px solid #e6ebf2 !important;
}

${root} .hero-iup-acc-chevron {
    display: inline-block;
    font-size: 12px;
    color: #64748b;
    transition: transform 0.15s ease;
    flex-shrink: 0;
}

${root} .${EXTRA_GRID_CLASS} > div[data-hero-expanded="1"] .hero-iup-acc-chevron {
    transform: rotate(90deg);
}

${root} .hero-iup-acc-title {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

${root} .${ACC_COUNT_CLASS} {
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

${root} .${ACC_COUNT_CLASS}.is-empty {
    background: #eef1f5;
    color: #7b8799;
}

${root} .${ACC_COUNT_CLASS}.is-filled {
    background: #e3efff;
    color: #1d4f9c;
    border: 1px solid #c3dafc;
}

${root} .${EXTRA_GRID_CLASS} .no-information-table-grid {
    padding: 8px 12px !important;
    font-size: 12px !important;
    color: #64748b !important;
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

function isElementVisible(el) {
    if (!el) return false;
    return el.style.display !== 'none' && getComputedStyle(el).display !== 'none';
}

function getSectionCount(section) {
    const infoCountEl = section.querySelector('.gridView--info i');
    if (infoCountEl) {
        const parsed = parseInt((infoCountEl.textContent || '').replace(/\D+/g, ''), 10);
        if (Number.isFinite(parsed)) return parsed;
    }
    const rows = section.querySelectorAll('.container-table table:not(.fixed) tbody tr');
    let count = 0;
    rows.forEach((tr) => {
        if (!tr.querySelector('.no-information-table-grid')) count++;
    });
    return count;
}

function enhanceDetailCard(view) {
    const tbody = view.querySelector('.viewTableWrapper > table.detail-view > tbody');
    if (!tbody) return { rowsCount: 0, halfRows: 0 };

    const rows = Array.from(tbody.querySelectorAll(':scope > tr'));
    const half = Math.ceil(rows.length / 2);

    if (tbody.style.getPropertyValue(HALF_ROWS_VAR) !== String(half)) {
        tbody.style.setProperty(HALF_ROWS_VAR, String(half));
    }

    rows.forEach((tr, idx) => {
        const col = idx < half ? 'left' : 'right';
        if (tr.dataset.heroIupCol !== col) tr.dataset.heroIupCol = col;

        const isFirst = idx === 0 || idx === half;
        if (isFirst) {
            if (tr.dataset.heroIupFirst !== '1') tr.dataset.heroIupFirst = '1';
        } else if (tr.dataset.heroIupFirst) {
            delete tr.dataset.heroIupFirst;
        }

        const isLast = idx === half - 1 || idx === rows.length - 1;
        if (isLast) {
            if (tr.dataset.heroIupLast !== '1') tr.dataset.heroIupLast = '1';
        } else if (tr.dataset.heroIupLast) {
            delete tr.dataset.heroIupLast;
        }

        const th = tr.querySelector(':scope > th');
        const td = tr.querySelector(':scope > td');
        if (!th || !td) return;

        const label = (th.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        const rawText = (td.textContent || '').replace(/\s+/g, ' ').trim();
        const lowerText = rawText.toLowerCase();

        if (label === 'статус') {
            td.classList.add('hero-iup-cell-status');
            if (!td.querySelector('.hero-iup-status-badge') && !td.querySelector('a, input, button')) {
                const badge = document.createElement('span');
                const isActive = lowerText.includes('актив') || lowerText === 'active';
                badge.className = `hero-iup-status-badge ${isActive ? 'is-active' : 'is-muted'}`;
                badge.textContent = rawText;
                td.textContent = '';
                td.appendChild(badge);
            }
        } else if (label.includes('подпись')) {
            td.classList.add('hero-iup-cell-sign');
            const isNo = lowerText === 'нет' || lowerText === 'жоқ' || lowerText === 'no' || lowerText === '' || lowerText === '-';
            td.classList.toggle('hero-iup-sign-no', isNo);
            td.classList.toggle('hero-iup-sign-yes', !isNo);
        } else if (label.includes('количество кредитов') || label === 'кредиты') {
            td.classList.add('hero-iup-cell-credits');
        }
    });

    return { rowsCount: rows.length, halfRows: half };
}

function buildSectionColumnMap(section, mainTable, knownKeys) {
    const dropMap = new Map();
    section.querySelectorAll('.invoDrop input[column]').forEach((input) => {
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

    return ths.map((th, i) => {
        if (dropMap.has(i)) {
            const key = dropMap.get(i);
            return knownKeys.has(key) ? key : 'other';
        }
        const sampleTd = sampleTds[i];
        if (
            th.querySelector('input[name="selection_all"], input[type="checkbox"].select-on-check-all') ||
            sampleTd?.querySelector('input[name="selection[]"], input[type="checkbox"]')
        ) {
            return 'selection';
        }
        const sortAttr = th.querySelector('a[data-sort]')?.getAttribute('data-sort')?.trim();
        if (sortAttr && knownKeys.has(sortAttr)) {
            return sortAttr;
        }
        const text = (th.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (text === 'id' && knownKeys.has('id')) return 'id';
        return 'other';
    });
}

function tagTableColumns(table, columnMap, markZeros) {
    let changed = false;
    table.querySelectorAll('thead tr, tbody tr').forEach((tr) => {
        const children = Array.from(tr.children);
        if (children.length === 1 && children[0].classList.contains('no-information-table-grid')) {
            return;
        }
        children.forEach((cell, i) => {
            const colKey = columnMap[i];
            if (!colKey) return;
            if (cell.dataset.heroCol !== colKey) {
                cell.dataset.heroCol = colKey;
                changed = true;
            }
            if (
                markZeros &&
                tr.parentElement?.tagName === 'TBODY' &&
                (colKey === 'lecture_count' || colKey === 'practice_count' || colKey === 'laboratory_count')
            ) {
                const txt = (cell.textContent || '').trim();
                const isZero = txt === '0';
                if (isZero) {
                    if (cell.dataset.heroZero !== '1') {
                        cell.dataset.heroZero = '1';
                        changed = true;
                    }
                } else if (cell.dataset.heroZero) {
                    delete cell.dataset.heroZero;
                    changed = true;
                }
            }
        });
    });
    return changed;
}

function syncContainerWidth(container) {
    if (!container) return;
    const widthPx = `${container.clientWidth}px`;
    if (container.clientWidth > 0 && container.style.getPropertyValue(CONTAINER_W_VAR) !== widthPx) {
        container.style.setProperty(CONTAINER_W_VAR, widthPx);
    }
}

function syncSubjectStickyOffsets(subjSection, columnMap) {
    const container = subjSection.querySelector('.container-table');
    const mainTable = subjSection.querySelector('.container-table table:not(.fixed)');
    if (!container || !mainTable) return false;

    let changed = false;
    const hasHScroll = container.clientWidth > 0 && container.scrollWidth > container.clientWidth + 2;
    if (hasHScroll !== container.classList.contains(HSCROLL_CLASS)) {
        container.classList.toggle(HSCROLL_CLASS, hasHScroll);
        changed = true;
    }

    const headRow = mainTable.querySelector('thead tr:first-child');
    const selIdx = columnMap.indexOf('selection');
    const idIdx = columnMap.indexOf('id');
    const nameIdx = columnMap.indexOf('name');

    const selVisible = selIdx !== -1 && isElementVisible(headRow?.children[selIdx]);
    const idVisible = idIdx !== -1 && isElementVisible(headRow?.children[idIdx]);

    let left = 0;
    if (selVisible && (nameIdx === -1 || selIdx < nameIdx)) {
        left += SUBJECT_COLUMN_SPECS.selection.w;
    }
    const idLeftPx = `${left}px`;
    if (subjSection.style.getPropertyValue(ID_LEFT_VAR) !== idLeftPx) {
        subjSection.style.setProperty(ID_LEFT_VAR, idLeftPx);
        changed = true;
    }
    if (idVisible && (nameIdx === -1 || idIdx < nameIdx)) {
        left += SUBJECT_COLUMN_SPECS.id.w;
    }
    const nameLeftPx = `${left}px`;
    if (subjSection.style.getPropertyValue(NAME_LEFT_VAR) !== nameLeftPx) {
        subjSection.style.setProperty(NAME_LEFT_VAR, nameLeftPx);
        changed = true;
    }

    return changed;
}

function ensureSubjectHeader(subjSection) {
    const count = getSectionCount(subjSection);
    let header = subjSection.querySelector(`:scope > .${MAIN_HEADER_CLASS}`);
    if (!header) {
        header = document.createElement('div');
        header.className = MAIN_HEADER_CLASS;

        const title = document.createElement('span');
        title.className = 'hero-iup-main-title';
        title.textContent = 'Дисциплины';

        const badge = document.createElement('span');
        badge.className = ACC_COUNT_CLASS;
        header.appendChild(title);
        header.appendChild(badge);

        subjSection.prepend(header);
    }

    const badge = header.querySelector(`.${ACC_COUNT_CLASS}`);
    if (badge) {
        const nextText = String(count);
        if (badge.textContent !== nextText) badge.textContent = nextText;
        badge.classList.toggle('is-filled', count > 0);
        badge.classList.toggle('is-empty', count === 0);
    }
}

const SUBJECT_KNOWN_KEYS = new Set(Object.keys(SUBJECT_COLUMN_SPECS));

function enhanceSubjectTable(view) {
    const subjSection = view.querySelector('.subject-index');
    if (!subjSection) return false;

    ensureSubjectHeader(subjSection);

    const container = subjSection.querySelector('.container-table');
    const mainTable = subjSection.querySelector('.container-table table:not(.fixed)');
    if (!mainTable) return false;

    const columnMap = buildSectionColumnMap(subjSection, mainTable, SUBJECT_KNOWN_KEYS);
    let changed = tagTableColumns(mainTable, columnMap, true);

    const fixedTable = subjSection.querySelector('.container-table table.fixed');
    if (fixedTable && tagTableColumns(fixedTable, columnMap, false)) {
        changed = true;
    }

    syncContainerWidth(container);
    if (syncSubjectStickyOffsets(subjSection, columnMap)) {
        changed = true;
    }

    return changed;
}

function getExtraKnownKeys(secClass) {
    const keys = new Set(Object.keys(EXTRA_COMMON_WIDTHS));
    const extra = EXTRA_SECTION_WIDTHS[secClass];
    if (extra) {
        Object.keys(extra).forEach((k) => keys.add(k));
    }
    return keys;
}

function updateExtraToolbar(view, sections) {
    const filledCount = sections.filter((s) => getSectionCount(s.el) > 0).length;
    const summaryEl = view.querySelector(`.${EXTRA_TOOLBAR_CLASS} .hero-iup-extra-summary`);
    if (summaryEl) {
        const nextSummary = `Заполнено: ${filledCount} из ${sections.length}`;
        if (summaryEl.textContent !== nextSummary) summaryEl.textContent = nextSummary;
    }

    const btn = document.getElementById(TOGGLE_ALL_BTN_ID);
    if (btn) {
        const hasCollapsed = sections.some((s) => s.el.dataset.heroExpanded !== '1');
        btn.textContent = hasCollapsed ? 'Развернуть все' : 'Свернуть пустые';
        btn.dataset.heroMode = hasCollapsed ? 'expand' : 'collapse';
    }
}

function syncAllContainers(view) {
    view.querySelectorAll('.container-table').forEach((container) => {
        syncContainerWidth(container);
    });
    const subjSection = view.querySelector('.subject-index');
    if (subjSection) {
        const mainTable = subjSection.querySelector('.container-table table:not(.fixed)');
        if (mainTable) {
            const columnMap = buildSectionColumnMap(subjSection, mainTable, SUBJECT_KNOWN_KEYS);
            syncSubjectStickyOffsets(subjSection, columnMap);
        }
    }
}

function enhanceExtraSections(view) {
    let grid = view.querySelector(`:scope > .${EXTRA_GRID_CLASS}`);
    const foundSections = [];

    if (!grid) {
        const matched = EXTRA_SECTION_CLASSES
            .map((cls) => ({ cls, el: view.querySelector(`:scope > .${cls}`) }))
            .filter((item) => item.el);

        if (matched.length === 0) return { sections: [], changed: false };

        const toolbar = document.createElement('div');
        toolbar.className = EXTRA_TOOLBAR_CLASS;
        toolbar.innerHTML = `
            <div class="hero-iup-extra-meta">
                <span class="hero-iup-extra-title">Дополнительные разделы</span>
                <span class="hero-iup-extra-summary"></span>
            </div>
            <button type="button" id="${TOGGLE_ALL_BTN_ID}">Развернуть все</button>
        `;

        grid = document.createElement('div');
        grid.className = EXTRA_GRID_CLASS;

        const firstEl = matched[0].el;
        view.insertBefore(toolbar, firstEl);
        view.insertBefore(grid, firstEl);

        matched.forEach(({ el }) => {
            grid.appendChild(el);
        });
    }

    EXTRA_SECTION_CLASSES.forEach((cls) => {
        const el = grid.querySelector(`:scope > .${cls}`);
        if (el) foundSections.push({ cls, el });
    });

    let changed = false;

    foundSections.forEach(({ cls, el }) => {
        const count = getSectionCount(el);
        const headingEl = el.querySelector('.content-page-navigations h1, :scope > h1, h1');
        const titleText = (headingEl?.textContent || cls).replace(/\s+/g, ' ').trim();

        let accHeader = el.querySelector(`:scope > .${ACC_HEADER_CLASS}`);
        if (!accHeader) {
            accHeader = document.createElement('button');
            accHeader.type = 'button';
            accHeader.className = ACC_HEADER_CLASS;

            const chevron = document.createElement('span');
            chevron.className = 'hero-iup-acc-chevron';
            chevron.setAttribute('aria-hidden', 'true');
            chevron.textContent = '▸';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'hero-iup-acc-title';
            titleSpan.textContent = titleText;

            const countSpan = document.createElement('span');
            countSpan.className = ACC_COUNT_CLASS;

            accHeader.appendChild(chevron);
            accHeader.appendChild(titleSpan);
            accHeader.appendChild(countSpan);

            accHeader.addEventListener('click', () => {
                const nextExpanded = el.dataset.heroExpanded === '1' ? '0' : '1';
                el.dataset.heroExpanded = nextExpanded;
                el.dataset.heroUserToggled = '1';
                accHeader.setAttribute('aria-expanded', String(nextExpanded === '1'));
                updateExtraToolbar(view, foundSections);
                requestAnimationFrame(() => {
                    syncAllContainers(view);
                    dispatchResizeSync();
                });
            });

            el.prepend(accHeader);
            changed = true;
        }

        const countSpan = accHeader.querySelector(`.${ACC_COUNT_CLASS}`);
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
        accHeader.setAttribute('aria-expanded', String(el.dataset.heroExpanded === '1'));

        const mainTable = el.querySelector('.container-table table:not(.fixed)');
        if (mainTable) {
            const knownKeys = getExtraKnownKeys(cls);
            const columnMap = buildSectionColumnMap(el, mainTable, knownKeys);
            if (tagTableColumns(mainTable, columnMap, false)) {
                changed = true;
            }
            const fixedTable = el.querySelector('.container-table table.fixed');
            if (fixedTable && tagTableColumns(fixedTable, columnMap, false)) {
                changed = true;
            }
            syncContainerWidth(el.querySelector('.container-table'));
        }
    });

    const toggleAllBtn = document.getElementById(TOGGLE_ALL_BTN_ID);
    if (toggleAllBtn && !toggleAllBtn.dataset.heroBound) {
        toggleAllBtn.dataset.heroBound = '1';
        toggleAllBtn.addEventListener('click', () => {
            const expand = toggleAllBtn.dataset.heroMode !== 'collapse';
            foundSections.forEach(({ el }) => {
                const count = getSectionCount(el);
                const next = expand || count > 0 ? '1' : '0';
                el.dataset.heroExpanded = next;
                el.dataset.heroUserToggled = '1';
                const hdr = el.querySelector(`:scope > .${ACC_HEADER_CLASS}`);
                if (hdr) hdr.setAttribute('aria-expanded', String(next === '1'));
            });
            updateExtraToolbar(view, foundSections);
            requestAnimationFrame(() => {
                syncAllContainers(view);
                dispatchResizeSync();
            });
        });
    }

    updateExtraToolbar(view, foundSections);

    return {
        sections: foundSections.map(({ cls, el }) => ({
            cls,
            count: getSectionCount(el),
            expanded: el.dataset.heroExpanded === '1',
        })),
        changed,
    };
}

export function initIupCompact(path) {
    if (!IUP_PATH_RE.test(path)) return false;

    addStyle(buildStyles());

    let compact = isCompactEnabled();
    let observer = null;
    let rafId = 0;
    let lastDetailInfo = { rowsCount: 0, halfRows: 0 };
    let lastExtraSections = [];

    function updateToggleButton(btn) {
        btn.classList.toggle('is-active', compact);
        btn.setAttribute('aria-pressed', String(compact));
        btn.textContent = compact ? 'Компактный вид: ВКЛ' : 'Компактный вид: ВЫКЛ';
        btn.title = compact
            ? 'Переключить на стандартный вид страницы ИУП'
            : 'Включить компактный вид страницы ИУП';
    }

    function applyMode(view) {
        view.classList.toggle(COMPACT_CLASS, compact);
        const btn = document.getElementById(BTN_ID);
        if (btn) updateToggleButton(btn);
    }

    function ensureToggleButton(view) {
        const navGroup = view.querySelector('.content-page-navigations .nav-btn-group');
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
            requestAnimationFrame(() => {
                syncAllContainers(view);
                dispatchResizeSync();
            });
        });

        navGroup.prepend(btn);
    }

    function refresh(view, forceSync = false) {
        ensureToggleButton(view);
        applyMode(view);
        lastDetailInfo = enhanceDetailCard(view);
        const subjChanged = enhanceSubjectTable(view);
        const extraResult = enhanceExtraSections(view);
        lastExtraSections = extraResult.sections;

        if (subjChanged || extraResult.changed || forceSync) {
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

    waitForElement('.individual-education-plan-view', () => {
        const view = document.querySelector('.individual-education-plan-view');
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

    registerDebugState('iupView', () => {
        const subjContainer = document.querySelector('.individual-education-plan-view .subject-index .container-table');
        const detailWrap = document.querySelector('.individual-education-plan-view .viewTableWrapper');
        return {
            compact,
            detailHeight: detailWrap ? Math.round(detailWrap.getBoundingClientRect().height) : null,
            detailRowsCount: lastDetailInfo.rowsCount,
            detailHalfRows: lastDetailInfo.halfRows,
            subjectScrollWidth: subjContainer ? subjContainer.scrollWidth : null,
            subjectClientWidth: subjContainer ? subjContainer.clientWidth : null,
            extraSections: lastExtraSections,
        };
    });

    return true;
}
