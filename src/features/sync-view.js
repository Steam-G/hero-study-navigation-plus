import { registerDebugState } from '../utils/debug.js';
import { waitForElement } from '../utils/dom.js';
import { addStyle } from '../utils/gm.js';

const STORAGE_KEY = 'hero-study-sync-compact';
const ROOT_CLASS = 'hero-sync-view-root';
const COMPACT_CLASS = 'hero-sync-compact';
const TOPBAR_CLASS = 'hero-sync-topbar';
const MAIN_CARD_CLASS = 'hero-sync-main-card';
const RAW_SECTIONS_CLASS = 'hero-sync-raw-sections';
const DASHBOARD_CLASS = 'hero-sync-dashboard';
const BTN_ID = 'hero-sync-compact-toggle';
const COPY_ALL_BTN_ID = 'hero-sync-copy-all';
const TOGGLE_OK_BTN_ID = 'hero-sync-toggle-ok';
const HALF_ROWS_VAR = '--hero-sync-half-rows';

const SYNC_PATH_RE = /^\/(?:ru|kk|en)\/sync-data\/view(?:\/|$)/i;

const FILTER_ALL = 'all';
const FILTER_CRITICAL = 'critical';
const FILTER_ERROR = 'error';
const FILTER_OK = 'ok';
const FILTER_SKIPPED = 'skipped';

function buildStyles() {
    const root = `.${ROOT_CLASS}.${COMPACT_CLASS}`;

    return `
/* Кнопка переключения компактного вида (видна в обоих режимах) */
.${ROOT_CLASS} .content-page-navigations.${TOPBAR_CLASS} {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    gap: 12px !important;
    flex-wrap: wrap !important;
}

.${ROOT_CLASS} .content-page-navigations.${TOPBAR_CLASS} .nav-btn-group {
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
    margin-left: auto !important;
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

/* Переключение между исходным видом и компактным дашбордом */
.${ROOT_CLASS}:not(.${COMPACT_CLASS}) .${DASHBOARD_CLASS} {
    display: none !important;
}

${root} .${RAW_SECTIONS_CLASS} {
    display: none !important;
}

${root} .${DASHBOARD_CLASS} {
    display: block;
}

/* Компактная верхняя шапка */
${root} .content-page-navigations.${TOPBAR_CLASS} {
    margin-bottom: 10px !important;
    padding-bottom: 6px !important;
    min-height: 0 !important;
    height: auto !important;
}

/* =====================================================================
 * БЛОК А: Основная информация (2 столбца 3x2, компактные строки)
 * ===================================================================== */
${root} .${MAIN_CARD_CLASS} {
    margin-bottom: 12px !important;
}

${root} .${MAIN_CARD_CLASS} .viewTableWrapper--title {
    height: 36px !important;
    min-height: 36px !important;
    line-height: 36px !important;
    padding: 0 36px 0 14px !important;
    font-size: 13.5px !important;
    font-weight: 600 !important;
}

${root} .${MAIN_CARD_CLASS}:not(.active) > table.detail-view {
    display: block !important;
    width: 100% !important;
}

${root} .${MAIN_CARD_CLASS}:not(.active) > table.detail-view > tbody {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    grid-auto-flow: column !important;
    grid-template-rows: repeat(var(${HALF_ROWS_VAR}, 3), auto) !important;
    width: 100% !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr {
    display: grid !important;
    grid-template-columns: 185px minmax(0, 1fr) !important;
    min-height: 30px !important;
    box-sizing: border-box !important;
    border-top: none !important;
    border-bottom: 1px solid #e6ebf2 !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr[data-hero-sync-col="left"] {
    border-left: 1px solid #d3dbe8 !important;
    border-right: 1px solid #d3dbe8 !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr[data-hero-sync-col="right"] {
    border-left: none !important;
    border-right: 1px solid #d3dbe8 !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr[data-hero-sync-first="1"] {
    border-top: 1px solid #d3dbe8 !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr[data-hero-sync-last="1"] {
    border-bottom: 1px solid #d3dbe8 !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr > th {
    padding: 4px 12px !important;
    font-size: 10px !important;
    line-height: 1.2 !important;
    box-sizing: border-box !important;
    display: flex !important;
    align-items: center !important;
    border: none !important;
    border-right: 1px solid #e6ebf2 !important;
}

${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr > td {
    padding: 4px 12px !important;
    font-size: 12.5px !important;
    line-height: 1.3 !important;
    box-sizing: border-box !important;
    display: flex !important;
    align-items: center !important;
    flex-wrap: wrap !important;
    gap: 6px !important;
    overflow-wrap: anywhere;
    border: none !important;
}

${root} .${MAIN_CARD_CLASS} td.hero-sync-cell-status .hero-sync-wrap {
    margin-left: 2px !important;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-status-badge,
${root} .${MAIN_CARD_CLASS} .hero-sync-student-badge {
    display: inline-flex;
    align-items: center;
    padding: 2px 9px;
    border-radius: 10px;
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1.3;
    width: fit-content;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-status-badge.is-ok {
    background: #e6f4ea;
    color: #137333 !important;
    border: 1px solid #b7dfc2;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-status-badge.is-warn {
    background: #fff8e1;
    color: #9a5b00 !important;
    border: 1px solid #f7d27a;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-status-badge.is-error {
    background: #fdecec;
    color: #b42318 !important;
    border: 1px solid #f5b8b4;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-status-badge.is-pending {
    background: #e8f0fe;
    color: #1d4f9c !important;
    border: 1px solid #c3dafc;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-status-badge.is-muted,
${root} .${MAIN_CARD_CLASS} .hero-sync-student-badge.is-muted {
    background: #eef1f5;
    color: #576478 !important;
    border: 1px solid #d3dbe8;
}

${root} .${MAIN_CARD_CLASS} .hero-sync-student-badge.is-active {
    background: #e6f4ea;
    color: #137333 !important;
    border: 1px solid #b7dfc2;
}

@media (max-width: 1100px) {
    ${root} .${MAIN_CARD_CLASS}:not(.active) > table.detail-view > tbody {
        grid-template-columns: 1fr !important;
        grid-auto-flow: row !important;
        grid-template-rows: none !important;
    }

    ${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr[data-hero-sync-col="right"] {
        border-left: 1px solid #d3dbe8 !important;
    }

    ${root} .${MAIN_CARD_CLASS} > table.detail-view > tbody > tr[data-hero-sync-col="right"][data-hero-sync-first="1"] {
        border-top: none !important;
    }
}

/* =====================================================================
 * БЛОК Б: Панель-сводка с фильтрами и действиями
 * ===================================================================== */
${root} .hero-sync-summary-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px 14px;
    flex-wrap: wrap;
    margin: 0 0 12px;
    padding: 8px 12px;
    border: 1px solid #d3dbe8;
    border-radius: 8px;
    background: #f7f9fc;
}

${root} .hero-sync-filters {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

${root} .hero-sync-filter-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 28px;
    padding: 0 10px;
    border-radius: 14px;
    border: 1px solid #c5d0de;
    background: #ffffff;
    color: #323945;
    font: 600 11.5px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    white-space: nowrap;
}

${root} .hero-sync-filter-chip:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

${root} .hero-sync-filter-chip .hero-sync-chip-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 18px;
    height: 18px;
    padding: 0 5px;
    border-radius: 9px;
    font-size: 10.5px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    background: #eef1f5;
    color: #475569;
}

${root} .hero-sync-filter-chip.is-active {
    background: #2d67c4;
    border-color: #2d67c4;
    color: #ffffff;
}

${root} .hero-sync-filter-chip.is-active .hero-sync-chip-count {
    background: rgba(255, 255, 255, 0.24);
    color: #ffffff;
}

${root} .hero-sync-filter-chip[data-filter="critical"] .hero-sync-chip-count {
    background: #fdecec;
    color: #b42318;
}

${root} .hero-sync-filter-chip[data-filter="critical"].is-active {
    background: #c62828;
    border-color: #c62828;
}

${root} .hero-sync-filter-chip[data-filter="critical"].is-active .hero-sync-chip-count {
    background: rgba(255, 255, 255, 0.24);
    color: #ffffff;
}

${root} .hero-sync-filter-chip[data-filter="error"] .hero-sync-chip-count {
    background: #fff3d6;
    color: #9a5b00;
}

${root} .hero-sync-filter-chip[data-filter="error"].is-active {
    background: #d97706;
    border-color: #d97706;
}

${root} .hero-sync-filter-chip[data-filter="error"].is-active .hero-sync-chip-count {
    background: rgba(255, 255, 255, 0.24);
    color: #ffffff;
}

${root} .hero-sync-filter-chip[data-filter="ok"] .hero-sync-chip-count {
    background: #e6f4ea;
    color: #137333;
}

${root} .hero-sync-filter-chip[data-filter="ok"].is-active {
    background: #1a7f46;
    border-color: #1a7f46;
}

${root} .hero-sync-filter-chip[data-filter="ok"].is-active .hero-sync-chip-count {
    background: rgba(255, 255, 255, 0.24);
    color: #ffffff;
}

${root} .hero-sync-filter-chip[data-filter="skipped"] .hero-sync-chip-count {
    background: #eef1f5;
    color: #576478;
}

${root} .hero-sync-filter-chip[data-filter="skipped"].is-active {
    background: #576478;
    border-color: #576478;
}

${root} .hero-sync-filter-chip[data-filter="skipped"].is-active .hero-sync-chip-count {
    background: rgba(255, 255, 255, 0.24);
    color: #ffffff;
}

${root} .hero-sync-actions {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
}

${root} .hero-sync-action-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 28px;
    padding: 0 11px;
    border-radius: 14px;
    border: 1px solid #c5d0de;
    background: #ffffff;
    color: #323945;
    font: 600 11.5px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    white-space: nowrap;
}

${root} .hero-sync-action-btn:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

${root} .hero-sync-action-btn.is-copied {
    background: #e6f4ea;
    border-color: #93d0a5;
    color: #137333;
}

/* =====================================================================
 * БЛОК В: Зона 1 — «Требуют внимания» (Critical Error / Error)
 * ===================================================================== */
${root} .hero-sync-zone {
    margin-bottom: 14px;
}

${root} .hero-sync-zone-header {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0 0 8px;
    padding: 0 2px;
}

${root} .hero-sync-zone-title {
    font-size: 13.5px;
    font-weight: 700;
    color: #191d22;
}

${root} .hero-sync-zone-count {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 22px;
    height: 19px;
    padding: 0 6px;
    border-radius: 10px;
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    background: #eef1f5;
    color: #576478;
}

${root} .hero-sync-zone-count.is-warn {
    background: #fff3d6;
    color: #9a5b00;
    border: 1px solid #f7d27a;
}

${root} .hero-sync-zone-count.is-critical {
    background: #fdecec;
    color: #b42318;
    border: 1px solid #f5b8b4;
}

${root} .hero-sync-all-ok-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 9px 14px;
    border-radius: 8px;
    border: 1px solid #b7dfc2;
    background: #e6f4ea;
    color: #137333;
    font-size: 12.5px;
    font-weight: 600;
}

${root} .hero-sync-issues-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px 12px;
    align-items: start;
}

${root} .hero-sync-issues-grid.is-single {
    grid-template-columns: 1fr;
}

@media (max-width: 980px) {
    ${root} .hero-sync-issues-grid {
        grid-template-columns: 1fr;
    }
}

${root} .hero-sync-issue-card {
    border: 1px solid #d3dbe8;
    border-left: 4px solid #f59e0b;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
    box-shadow: 0 1px 3px rgba(25, 29, 34, 0.04);
}

${root} .hero-sync-issue-card.is-critical {
    border-left-color: #d92d20;
    border-color: #f0c2be;
    border-left-width: 4px;
}

${root} .hero-sync-issue-card.is-error {
    border-left-color: #e09100;
    border-color: #eed6a1;
    border-left-width: 4px;
}

${root} .hero-sync-issue-head {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 12px;
    background: #fffaf0;
    border-bottom: 1px solid #f2e5c6;
}

${root} .hero-sync-issue-card.is-critical .hero-sync-issue-head {
    background: #fff5f5;
    border-bottom-color: #f5d0cc;
}

${root} .hero-sync-issue-card.is-collapsed .hero-sync-issue-head {
    border-bottom: none;
}

${root} .hero-sync-issue-toggle {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex: 1 1 auto;
    min-width: 0;
    padding: 0;
    margin: 0;
    border: none;
    background: transparent;
    color: #191d22;
    font: 600 13px/1.25 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    text-align: left;
    cursor: pointer;
}

${root} .hero-sync-chevron {
    display: inline-block;
    width: 6px;
    height: 6px;
    margin: 0 3px 0 2px;
    border-right: 1.8px solid #64748b;
    border-bottom: 1.8px solid #64748b;
    transform: rotate(-45deg);
    transition: transform 0.15s ease;
    flex-shrink: 0;
    font-size: 0;
    line-height: 0;
}

${root} .hero-sync-card-expanded .hero-sync-chevron {
    transform: rotate(45deg);
}

${root} .hero-sync-issue-title {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

${root} .hero-sync-issue-badge {
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    border-radius: 10px;
    font-size: 10.5px;
    font-weight: 700;
    white-space: nowrap;
    flex-shrink: 0;
}

${root} .hero-sync-issue-badge.is-error {
    background: #fff3d6;
    color: #9a5b00;
    border: 1px solid #f7d27a;
}

${root} .hero-sync-issue-badge.is-critical {
    background: #fdecec;
    color: #b42318;
    border: 1px solid #f5b8b4;
}

${root} .hero-sync-copy-btn {
    display: inline-flex;
    align-items: center;
    height: 24px;
    padding: 0 9px;
    border-radius: 12px;
    border: 1px solid #d3dbe8;
    background: #ffffff;
    color: #475569;
    font: 600 11px/1 SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
}

${root} .hero-sync-copy-btn:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

${root} .hero-sync-copy-btn.is-copied {
    background: #e6f4ea;
    border-color: #93d0a5;
    color: #137333;
}

${root} .hero-sync-issue-body {
    padding: 8px 12px 6px;
}

${root} .hero-sync-issue-card.is-collapsed .hero-sync-issue-body,
${root} .hero-sync-issue-card.is-collapsed .hero-sync-issue-footer {
    display: none;
}

${root} .hero-sync-err-group + .hero-sync-err-group {
    margin-top: 8px;
}

${root} .hero-sync-err-group-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin-bottom: 4px;
}

${root} .hero-sync-err-group.is-critical .hero-sync-err-group-label {
    color: #b42318;
}

${root} .hero-sync-err-group.is-error .hero-sync-err-group-label {
    color: #9a5b00;
}

${root} .hero-sync-err-list {
    margin: 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 4px;
}

${root} .hero-sync-err-item {
    position: relative;
    padding: 4px 8px 4px 10px;
    border-radius: 5px;
    font-size: 12px;
    line-height: 1.38;
    color: #1f2937;
    overflow-wrap: anywhere;
}

${root} .hero-sync-err-group.is-critical .hero-sync-err-item {
    background: #fff5f5;
    border-left: 3px solid #d92d20;
}

${root} .hero-sync-err-group.is-error .hero-sync-err-item {
    background: #fffbf2;
    border-left: 3px solid #e09100;
}

${root} .hero-sync-extra-kv {
    margin-top: 8px;
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
}

${root} .hero-sync-extra-kv th,
${root} .hero-sync-extra-kv td {
    padding: 3px 6px;
    border-top: 1px solid #edf1f7;
    text-align: left;
    vertical-align: top;
}

${root} .hero-sync-extra-kv th {
    width: 34%;
    color: #576478;
    font-weight: 600;
}

${root} .hero-sync-issue-footer {
    padding: 5px 12px 6px;
    border-top: 1px solid #edf1f7;
    background: #fafbfd;
    font-size: 11px;
    line-height: 1.3;
    color: #64748b;
    font-variant-numeric: tabular-nums;
}

/* =====================================================================
 * БЛОК Г: Зона 2 — «Остальные разделы» (Успешно + Пропущено)
 * ===================================================================== */
${root} .hero-sync-ok-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px 10px;
    align-items: start;
    margin-bottom: 10px;
}

@media (max-width: 1200px) {
    ${root} .hero-sync-ok-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 760px) {
    ${root} .hero-sync-ok-grid {
        grid-template-columns: 1fr;
    }
}

${root} .hero-sync-ok-card {
    border: 1px solid #d3dbe8;
    border-left: 3px solid #2da44e;
    border-radius: 7px;
    background: #ffffff;
    overflow: hidden;
    min-width: 0;
}

${root} .hero-sync-ok-head {
    display: flex;
    flex-direction: column;
    gap: 3px;
    width: 100%;
    padding: 7px 10px;
    margin: 0;
    border: none;
    background: transparent;
    text-align: left;
    cursor: pointer;
    box-sizing: border-box;
    transition: background-color 0.15s ease;
}

${root} .hero-sync-ok-head:hover {
    background: #f4f9f5;
}

${root} .hero-sync-ok-card.hero-sync-card-expanded .hero-sync-ok-head {
    background: #f4f9f5;
    border-bottom: 1px solid #e1ede4;
}

${root} .hero-sync-ok-top {
    display: flex;
    align-items: center;
    gap: 6px;
    width: 100%;
    min-width: 0;
}

${root} .hero-sync-ok-title {
    flex: 1 1 auto;
    min-width: 0;
    font-size: 12.5px;
    font-weight: 600;
    color: #191d22;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

${root} .hero-sync-ok-badge {
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 9px;
    background: #e6f4ea;
    color: #137333;
    border: 1px solid #b7dfc2;
    font-size: 10.5px;
    font-weight: 700;
    flex-shrink: 0;
}

${root} .hero-sync-ok-meta {
    padding-left: 18px;
    font-size: 11px;
    color: #64748b;
    font-variant-numeric: tabular-nums;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

${root} .hero-sync-ok-body {
    display: none;
    padding: 6px 10px 8px;
}

${root} .hero-sync-ok-card.hero-sync-card-expanded .hero-sync-ok-body {
    display: block;
}

${root} .hero-sync-detail-mini {
    width: 100%;
    border-collapse: collapse;
    font-size: 11.5px;
}

${root} .hero-sync-detail-mini tr + tr td,
${root} .hero-sync-detail-mini tr + tr th {
    border-top: 1px solid #edf1f7;
}

${root} .hero-sync-detail-mini th {
    width: 44%;
    padding: 3px 6px 3px 0;
    font-weight: 600;
    font-size: 10.5px;
    color: #576478;
    text-align: left;
    vertical-align: top;
}

${root} .hero-sync-detail-mini td {
    padding: 3px 0 3px 6px;
    color: #1f2937;
    vertical-align: top;
    overflow-wrap: anywhere;
}

${root} .hero-sync-skipped-grid {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 8px;
}

${root} .hero-sync-skipped-card {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 5px 10px;
    border-radius: 7px;
    border: 1px dashed #cbd5e1;
    background: #f8fafc;
    color: #475569;
    font-size: 12px;
    line-height: 1.25;
    max-width: 100%;
}

${root} .hero-sync-skipped-title {
    font-weight: 500;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

${root} .hero-sync-skipped-badge {
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 9px;
    background: #e9eef5;
    color: #64748b;
    font-size: 10px;
    font-weight: 600;
    white-space: nowrap;
    flex-shrink: 0;
}

${root} .hero-sync-is-hidden {
    display: none !important;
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

function normalizeInline(str) {
    return (str || '').replace(/\s+/g, ' ').trim();
}

function splitErrorLines(cell) {
    if (!cell) return [];
    const clone = cell.cloneNode(true);
    clone.querySelectorAll('br').forEach((br) => {
        br.replaceWith('\n');
    });
    const raw = clone.textContent || '';
    return raw
        .split(/\r?\n/)
        .map((line) => line.replace(/[ \t\f\v]+/g, ' ').trim())
        .filter(Boolean);
}

function copyTextToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return fallbackCopy(text);
}

function fallbackCopy(text) {
    return new Promise((resolve, reject) => {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-9999px';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        try {
            const ok = document.execCommand('copy');
            document.body.removeChild(ta);
            if (ok) resolve();
            else reject(new Error('execCommand copy failed'));
        } catch (err) {
            document.body.removeChild(ta);
            reject(err);
        }
    });
}

function flashCopied(btn, originalText) {
    if (!btn) return;
    btn.classList.add('is-copied');
    btn.textContent = 'Скопировано';
    clearTimeout(btn._heroCopyTimer);
    btn._heroCopyTimer = setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.textContent = originalText;
    }, 1500);
}

function findSyncRoot() {
    const known = document.querySelector('.absence-type-view');
    if (known && known.querySelector('.viewTableWrapper table.detail-view')) {
        return known;
    }
    const firstWrap = document.querySelector('.page-content .viewTableWrapper');
    if (firstWrap?.parentElement) {
        return firstWrap.parentElement;
    }
    return null;
}

function findMainAndRawSections(root) {
    const firstWrap = root.querySelector(':scope > .viewTableWrapper');
    if (!firstWrap) return { mainWrap: null, rawContainer: null, sectionWrappers: [] };

    const siblingContainer = Array.from(root.children).find(
        (el) =>
            el !== firstWrap &&
            !el.classList.contains(DASHBOARD_CLASS) &&
            !el.classList.contains('content-page-navigations') &&
            el.querySelectorAll('.viewTableWrapper').length > 0
    );

    if (siblingContainer) {
        return {
            mainWrap: firstWrap,
            rawContainer: siblingContainer,
            sectionWrappers: Array.from(siblingContainer.querySelectorAll('.viewTableWrapper')),
        };
    }

    const directWrappers = Array.from(root.querySelectorAll(':scope > .viewTableWrapper')).slice(1);
    return {
        mainWrap: firstWrap,
        rawContainer: directWrappers.length > 0 ? null : null,
        sectionWrappers: directWrappers,
    };
}

function classifyMainSyncStatus(text) {
    const lower = text.toLowerCase();
    if (/критич|critical|не удалось|ошибка синхр|сбой|failed/.test(lower) && !/с ошибками/.test(lower)) {
        return 'is-error';
    }
    if (/с ошибками|частич|предупрежд|warn/.test(lower)) {
        return 'is-warn';
    }
    if (/в очереди|в процессе|обработк|ожидани|pending/.test(lower)) {
        return 'is-pending';
    }
    if (/успеш|синхронизировано|готов|completed|success/.test(lower)) {
        return 'is-ok';
    }
    return 'is-muted';
}

function enhanceMainCard(mainWrap) {
    if (!mainWrap) return { rowsCount: 0, studentName: '', recordId: '' };

    mainWrap.classList.add(MAIN_CARD_CLASS);
    const tbody = mainWrap.querySelector(':scope > table.detail-view > tbody');
    if (!tbody) return { rowsCount: 0, studentName: '', recordId: '' };

    const rows = Array.from(tbody.querySelectorAll(':scope > tr'));
    const half = Math.ceil(rows.length / 2);

    if (tbody.style.getPropertyValue(HALF_ROWS_VAR) !== String(half)) {
        tbody.style.setProperty(HALF_ROWS_VAR, String(half));
    }

    let studentName = '';

    rows.forEach((tr, idx) => {
        const col = idx < half ? 'left' : 'right';
        if (tr.dataset.heroSyncCol !== col) tr.dataset.heroSyncCol = col;

        const isFirst = idx === 0 || idx === half;
        if (isFirst) tr.dataset.heroSyncFirst = '1';
        else delete tr.dataset.heroSyncFirst;

        const isLast = idx === half - 1 || idx === rows.length - 1;
        if (isLast) tr.dataset.heroSyncLast = '1';
        else delete tr.dataset.heroSyncLast;

        const th = tr.querySelector(':scope > th');
        const td = tr.querySelector(':scope > td');
        if (!th || !td) return;

        const label = normalizeInline(th.textContent).toLowerCase();

        if (label === 'фио' || label === 'аты-жөні' || label === 'full name') {
            studentName = normalizeInline(td.textContent);
        } else if (label.includes('статус синхронизации') || label.includes('sync status')) {
            td.classList.add('hero-sync-cell-status');
            if (!td.querySelector('.hero-sync-status-badge')) {
                const statusEl = Array.from(td.children).find(
                    (el) => !el.classList.contains('hero-sync-wrap')
                );
                if (statusEl) {
                    const txt = normalizeInline(statusEl.textContent);
                    if (txt) {
                        statusEl.classList.add('hero-sync-status-badge', classifyMainSyncStatus(txt));
                    }
                } else {
                    const textNodes = Array.from(td.childNodes).filter(
                        (n) => n.nodeType === Node.TEXT_NODE && normalizeInline(n.textContent)
                    );
                    if (textNodes.length > 0) {
                        const rawText = normalizeInline(textNodes.map((n) => n.textContent).join(' '));
                        const badge = document.createElement('span');
                        badge.className = `hero-sync-status-badge ${classifyMainSyncStatus(rawText)}`;
                        badge.textContent = rawText;
                        td.insertBefore(badge, textNodes[0]);
                        textNodes.forEach((n) => n.remove());
                    }
                }
            }
        } else if (label.includes('статус студента') || label.includes('student status')) {
            td.classList.add('hero-sync-cell-student');
            if (!td.querySelector('.hero-sync-student-badge') && !td.querySelector('a, button, input')) {
                const txt = normalizeInline(td.textContent);
                if (txt) {
                    const isActive = /обуча|active|оқид/i.test(txt);
                    const badge = document.createElement('span');
                    badge.className = `hero-sync-student-badge ${isActive ? 'is-active' : 'is-muted'}`;
                    badge.textContent = txt;
                    td.textContent = '';
                    td.appendChild(badge);
                }
            }
        }
    });

    const urlId = new URLSearchParams(window.location.search).get('id');
    const h1Text = normalizeInline(document.querySelector(`.${ROOT_CLASS} h1`)?.textContent);
    const recordId = urlId || h1Text || '';

    return { rowsCount: rows.length, studentName, recordId };
}

function parseTitle(titleEl) {
    const rawTitle = normalizeInline(titleEl?.textContent);
    let title = rawTitle;
    let skipReason = '';

    const parenMatch = title.match(/\(([^()]*)\)\s*$/);
    if (parenMatch) {
        const inner = normalizeInline(parenMatch[1]);
        if (/пропущен|нет данных|skipped|no data/i.test(inner)) {
            skipReason = inner;
            title = normalizeInline(title.slice(0, parenMatch.index));
        }
    }

    title = title.replace(/:\s*$/, '').trim();
    return { rawTitle, title: title || rawTitle, skipReason };
}

function isRedColor(colorStr) {
    if (!colorStr) return false;
    const s = colorStr.toLowerCase();
    if (/#(?:d92d20|dc2626|e53935|c62828|ff0000|f44336|d14124|e05a40)/.test(s)) return true;
    const rgb = s.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgb) {
        const r = Number(rgb[1]);
        const g = Number(rgb[2]);
        const b = Number(rgb[3]);
        return r > 170 && g < 95 && b < 95;
    }
    return false;
}

function isAmberColor(colorStr) {
    if (!colorStr) return false;
    const s = colorStr.toLowerCase();
    if (/#(?:ffb500|f59e0b|d97706|ff9800|ffa500)/.test(s)) return true;
    const rgb = s.match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (rgb) {
        const r = Number(rgb[1]);
        const g = Number(rgb[2]);
        const b = Number(rgb[3]);
        return r > 200 && g >= 120 && g <= 210 && b < 80;
    }
    return false;
}

function parseSectionWrapper(wrap, index) {
    const titleEl = wrap.querySelector('.viewTableWrapper--title');
    const { rawTitle, title, skipReason } = parseTitle(titleEl);
    const titleColor = titleEl ? titleEl.style.color || getComputedStyle(titleEl).color : '';

    const table = wrap.querySelector('table.detail-view');
    const trs = table ? Array.from(table.querySelectorAll('tbody > tr, tr')) : [];
    const seen = new Set();

    let errorLines = [];
    let criticalLines = [];
    let createdAt = '';
    let syncedAt = '';
    let creator = '';
    const allRows = [];
    const otherRows = [];

    trs.forEach((tr) => {
        if (seen.has(tr)) return;
        seen.add(tr);

        const th = tr.querySelector('th');
        const td = tr.querySelector('td');
        if (!th && !td) return;

        const key = normalizeInline(th?.textContent);
        const keyLower = key.toLowerCase();
        const valInline = normalizeInline(td?.textContent);

        allRows.push({
            key,
            keyLower,
            value: valInline,
            tdHtml: td ? td.innerHTML : '',
            hasElement: Boolean(td?.querySelector('a, button, span, div')),
            lines: splitErrorLines(td),
        });

        if (/^critical\s*error$|^критическ/i.test(keyLower)) {
            criticalLines = criticalLines.concat(splitErrorLines(td));
        } else if (/^error$|^ошибк/i.test(keyLower)) {
            errorLines = errorLines.concat(splitErrorLines(td));
        } else if (/создания запроса|created/i.test(keyLower)) {
            createdAt = valInline;
        } else if (/синхронизации|synced|updated/i.test(keyLower)) {
            syncedAt = valInline;
        } else if (/создатель|creator|автор/i.test(keyLower)) {
            creator = valInline;
        } else if (valInline) {
            otherRows.push({ key, td });
        }
    });

    let status = FILTER_OK;
    if (criticalLines.length > 0 || (isRedColor(titleColor) && allRows.length > 0)) {
        status = FILTER_CRITICAL;
    } else if (errorLines.length > 0 || (isAmberColor(titleColor) && allRows.length > 0)) {
        status = FILTER_ERROR;
    } else if (allRows.length === 0 || skipReason || /пропущен|нет данных/i.test(rawTitle)) {
        status = FILTER_SKIPPED;
    }

    return {
        id: `sec-${index}`,
        index,
        title,
        rawTitle,
        skipReason,
        status,
        errorLines,
        criticalLines,
        createdAt,
        syncedAt,
        creator,
        otherRows,
        allRows,
    };
}

function formatMetaLine(section) {
    const parts = [];
    if (section.createdAt && section.syncedAt) {
        if (section.createdAt === section.syncedAt) {
            parts.push(`Синхр.: ${section.syncedAt}`);
        } else {
            parts.push(`Запрос: ${section.createdAt}`);
            parts.push(`Синхр.: ${section.syncedAt}`);
        }
    } else if (section.syncedAt) {
        parts.push(`Синхр.: ${section.syncedAt}`);
    } else if (section.createdAt) {
        parts.push(`Запрос: ${section.createdAt}`);
    }

    if (section.creator) {
        parts.push(section.creator);
    }

    return parts.join(' · ');
}

function formatSingleSectionErrors(section) {
    const lines = [`${section.title}:`];
    section.criticalLines.forEach((line) => {
        lines.push(`  - [Critical] ${line}`);
    });
    section.errorLines.forEach((line) => {
        lines.push(`  - ${line}`);
    });
    return lines.join('\n');
}

function formatAllErrors(sections, { studentName, recordId }) {
    const issueSections = sections
        .filter((s) => s.status === FILTER_CRITICAL || s.status === FILTER_ERROR)
        .sort((a, b) => {
            if (a.status !== b.status) return a.status === FILTER_CRITICAL ? -1 : 1;
            return a.index - b.index;
        });

    const headerParts = [];
    if (studentName) headerParts.push(studentName);
    if (recordId) headerParts.push(`(ID ${recordId})`);
    const lines = [];
    if (headerParts.length > 0) {
        lines.push(`${headerParts.join(' ')}:`);
    }

    issueSections.forEach((section) => {
        lines.push(`• ${section.title}:`);
        section.criticalLines.forEach((line) => {
            lines.push(`  - [Critical] ${line}`);
        });
        section.errorLines.forEach((line) => {
            lines.push(`  - ${line}`);
        });
        if (section.criticalLines.length === 0 && section.errorLines.length === 0) {
            lines.push('  - Ошибка синхронизации (текст ошибки не указан)');
        }
    });

    return lines.join('\n');
}

function buildDetailMiniTable(rows) {
    const table = document.createElement('table');
    table.className = 'hero-sync-detail-mini';
    const tbody = document.createElement('tbody');

    rows.forEach((row) => {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.textContent = row.key;
        const td = document.createElement('td');
        if (row.value) {
            if (row.hasElement) {
                td.innerHTML = row.tdHtml;
            } else if (row.lines.length > 1) {
                row.lines.forEach((line, idx) => {
                    if (idx > 0) td.appendChild(document.createElement('br'));
                    td.appendChild(document.createTextNode(line));
                });
            } else {
                td.textContent = row.value;
            }
        } else {
            td.textContent = '—';
            td.style.opacity = '0.45';
        }
        tr.appendChild(th);
        tr.appendChild(td);
        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    return table;
}

function buildExtraKvTable(otherRows) {
    const table = document.createElement('table');
    table.className = 'hero-sync-extra-kv';
    const tbody = document.createElement('tbody');

    otherRows.forEach(({ key, td }) => {
        const tr = document.createElement('tr');
        const th = document.createElement('th');
        th.textContent = key;
        const cell = document.createElement('td');
        if (td) {
            cell.innerHTML = td.innerHTML;
        }
        tr.appendChild(th);
        tr.appendChild(cell);
        tbody.appendChild(tr);
    });

    table.appendChild(tbody);
    return table;
}

function createIssueCard(section, state, onToggleExpand) {
    const card = document.createElement('div');
    const isCritical = section.status === FILTER_CRITICAL;
    const isExpanded = state.expandedIds.has(section.id);

    card.className = `hero-sync-issue-card ${isCritical ? 'is-critical' : 'is-error'} ${isExpanded ? 'hero-sync-card-expanded' : 'is-collapsed'}`;
    card.dataset.sectionId = section.id;
    card.dataset.status = section.status;

    const head = document.createElement('div');
    head.className = 'hero-sync-issue-head';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'hero-sync-issue-toggle';
    toggleBtn.setAttribute('aria-expanded', String(isExpanded));

    const chevron = document.createElement('span');
    chevron.className = 'hero-sync-chevron';
    chevron.setAttribute('aria-hidden', 'true');

    const titleSpan = document.createElement('span');
    titleSpan.className = 'hero-sync-issue-title';
    titleSpan.textContent = section.title;
    titleSpan.title = section.title;

    toggleBtn.append(chevron, titleSpan);
    toggleBtn.addEventListener('click', () => {
        onToggleExpand(section.id);
    });

    const totalErrCount = section.criticalLines.length + section.errorLines.length;
    const badge = document.createElement('span');
    badge.className = `hero-sync-issue-badge ${isCritical ? 'is-critical' : 'is-error'}`;
    if (isCritical) {
        badge.textContent = totalErrCount > 1 ? `Крит. · ${totalErrCount}` : 'Крит. ошибка';
    } else {
        badge.textContent = totalErrCount > 1 ? `Ошибок: ${totalErrCount}` : 'Ошибка';
    }

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'hero-sync-copy-btn';
    copyBtn.textContent = 'Копировать';
    copyBtn.title = 'Скопировать ошибки этого раздела';
    copyBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const text = formatSingleSectionErrors(section);
        copyTextToClipboard(text).then(() => flashCopied(copyBtn, 'Копировать'));
    });

    head.append(toggleBtn, badge, copyBtn);
    card.appendChild(head);

    const body = document.createElement('div');
    body.className = 'hero-sync-issue-body';

    const appendGroup = (lines, typeClass, labelText) => {
        if (lines.length === 0) return;
        const group = document.createElement('div');
        group.className = `hero-sync-err-group ${typeClass}`;

        const label = document.createElement('div');
        label.className = 'hero-sync-err-group-label';
        label.textContent = labelText;

        const list = document.createElement('ul');
        list.className = 'hero-sync-err-list';
        lines.forEach((line) => {
            const li = document.createElement('li');
            li.className = 'hero-sync-err-item';
            li.textContent = line;
            list.appendChild(li);
        });

        group.append(label, list);
        body.appendChild(group);
    };

    appendGroup(section.criticalLines, 'is-critical', 'Critical Error');
    appendGroup(section.errorLines, 'is-error', 'Error');

    if (section.otherRows.length > 0) {
        body.appendChild(buildExtraKvTable(section.otherRows));
    }

    card.appendChild(body);

    const metaText = formatMetaLine(section);
    if (metaText) {
        const footer = document.createElement('div');
        footer.className = 'hero-sync-issue-footer';
        footer.textContent = metaText;
        card.appendChild(footer);
    }

    return card;
}

function createOkCard(section, state, onToggleExpand) {
    const isExpanded = state.expandedIds.has(section.id);
    const card = document.createElement('div');
    card.className = `hero-sync-ok-card ${isExpanded ? 'hero-sync-card-expanded' : ''}`;
    card.dataset.sectionId = section.id;
    card.dataset.status = FILTER_OK;

    const head = document.createElement('button');
    head.type = 'button';
    head.className = 'hero-sync-ok-head';
    head.setAttribute('aria-expanded', String(isExpanded));

    const top = document.createElement('div');
    top.className = 'hero-sync-ok-top';

    const chevron = document.createElement('span');
    chevron.className = 'hero-sync-chevron';
    chevron.setAttribute('aria-hidden', 'true');

    const title = document.createElement('span');
    title.className = 'hero-sync-ok-title';
    title.textContent = section.title;
    title.title = section.title;

    const badge = document.createElement('span');
    badge.className = 'hero-sync-ok-badge';
    badge.textContent = 'ОК';

    top.append(chevron, title, badge);
    head.appendChild(top);

    const metaText = formatMetaLine(section);
    if (metaText) {
        const meta = document.createElement('div');
        meta.className = 'hero-sync-ok-meta';
        meta.textContent = metaText;
        meta.title = metaText;
        head.appendChild(meta);
    }

    head.addEventListener('click', () => {
        onToggleExpand(section.id);
    });

    const body = document.createElement('div');
    body.className = 'hero-sync-ok-body';
    if (section.allRows.length > 0) {
        body.appendChild(buildDetailMiniTable(section.allRows));
    }

    card.append(head, body);
    return card;
}

function createSkippedCard(section) {
    const card = document.createElement('div');
    card.className = 'hero-sync-skipped-card';
    card.dataset.sectionId = section.id;
    card.dataset.status = FILTER_SKIPPED;
    card.title = section.skipReason || section.rawTitle;

    const title = document.createElement('span');
    title.className = 'hero-sync-skipped-title';
    title.textContent = section.title;

    const badge = document.createElement('span');
    badge.className = 'hero-sync-skipped-badge';
    badge.textContent = 'Нет данных';

    card.append(title, badge);
    return card;
}

export function initSyncDataCompact(path) {
    if (!SYNC_PATH_RE.test(path)) return false;

    addStyle(buildStyles());

    let compact = isCompactEnabled();
    let observer = null;
    let isSelfUpdating = false;
    let rafId = 0;

    const state = {
        activeFilter: FILTER_ALL,
        expandedIds: new Set(),
        initializedIds: new Set(),
        sections: [],
        mainInfo: { rowsCount: 0, studentName: '', recordId: '' },
    };

    function getCounts(sections) {
        const counts = {
            total: sections.length,
            critical: 0,
            error: 0,
            ok: 0,
            skipped: 0,
        };
        sections.forEach((s) => {
            if (counts[s.status] !== undefined) counts[s.status]++;
        });
        return counts;
    }

    function updateToggleButton(btn) {
        btn.classList.toggle('is-active', compact);
        btn.setAttribute('aria-pressed', String(compact));
        btn.textContent = compact ? 'Компактный вид: ВКЛ' : 'Компактный вид: ВЫКЛ';
        btn.title = compact
            ? 'Переключить на стандартный вид страницы синхронизации'
            : 'Включить компактный вид страницы синхронизации';
    }

    function applyMode(root) {
        root.classList.toggle(COMPACT_CLASS, compact);
        const btn = document.getElementById(BTN_ID);
        if (btn) updateToggleButton(btn);
    }

    function ensureToggleButton(root) {
        const topbar = root.querySelector(':scope > .content-page-navigations');
        if (!topbar) return;

        topbar.classList.add(TOPBAR_CLASS);

        let navGroup = topbar.querySelector(':scope > .nav-btn-group');
        if (!navGroup) {
            navGroup = document.createElement('div');
            navGroup.className = 'nav-btn-group';
            topbar.appendChild(navGroup);
        }

        let btn = document.getElementById(BTN_ID);
        if (btn) {
            updateToggleButton(btn);
            return;
        }

        btn = document.createElement('button');
        btn.type = 'button';
        btn.id = BTN_ID;
        updateToggleButton(btn);

        btn.addEventListener('click', () => {
            compact = !compact;
            saveCompactEnabled(compact);
            applyMode(root);
        });

        navGroup.appendChild(btn);
    }

    function renderDashboard(root, mainWrap) {
        let dashboard = root.querySelector(`:scope > .${DASHBOARD_CLASS}`);

        if (state.sections.length === 0) {
            if (dashboard) dashboard.remove();
            return;
        }

        if (!dashboard) {
            dashboard = document.createElement('div');
            dashboard.className = DASHBOARD_CLASS;
            mainWrap.after(dashboard);
        }

        const counts = getCounts(state.sections);
        const hasIssues = counts.critical > 0 || counts.error > 0;
        const okSections = state.sections.filter((s) => s.status === FILTER_OK);
        const skippedSections = state.sections.filter((s) => s.status === FILTER_SKIPPED);
        const issueSections = state.sections
            .filter((s) => s.status === FILTER_CRITICAL || s.status === FILTER_ERROR)
            .sort((a, b) => {
                if (a.status !== b.status) return a.status === FILTER_CRITICAL ? -1 : 1;
                return a.index - b.index;
            });

        if (state.activeFilter !== FILTER_ALL && counts[state.activeFilter] === 0) {
            state.activeFilter = FILTER_ALL;
        }

        const onToggleExpand = (sectionId) => {
            if (state.expandedIds.has(sectionId)) {
                state.expandedIds.delete(sectionId);
            } else {
                state.expandedIds.add(sectionId);
            }
            isSelfUpdating = true;
            renderDashboard(root, mainWrap);
            isSelfUpdating = false;
        };

        const fragment = document.createDocumentFragment();

        // Панель-сводка
        const summaryBar = document.createElement('div');
        summaryBar.className = 'hero-sync-summary-bar';

        const filtersWrap = document.createElement('div');
        filtersWrap.className = 'hero-sync-filters';

        const chipDefs = [
            { key: FILTER_ALL, label: 'Все', count: counts.total, always: true },
            { key: FILTER_CRITICAL, label: 'Крит. ошибки', count: counts.critical, always: false },
            { key: FILTER_ERROR, label: 'Ошибки', count: counts.error, always: false },
            { key: FILTER_OK, label: 'Успешно', count: counts.ok, always: false },
            { key: FILTER_SKIPPED, label: 'Пропущено', count: counts.skipped, always: false },
        ];

        chipDefs.forEach(({ key, label, count, always }) => {
            if (!always && count === 0) return;
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `hero-sync-filter-chip ${state.activeFilter === key ? 'is-active' : ''}`;
            chip.dataset.filter = key;
            chip.setAttribute('aria-pressed', String(state.activeFilter === key));

            const lbl = document.createElement('span');
            lbl.textContent = label;
            const cnt = document.createElement('span');
            cnt.className = 'hero-sync-chip-count';
            cnt.textContent = String(count);

            chip.append(lbl, cnt);
            chip.addEventListener('click', () => {
                state.activeFilter = key;
                isSelfUpdating = true;
                renderDashboard(root, mainWrap);
                isSelfUpdating = false;
            });
            filtersWrap.appendChild(chip);
        });

        const actionsWrap = document.createElement('div');
        actionsWrap.className = 'hero-sync-actions';

        if (hasIssues) {
            const copyAllBtn = document.createElement('button');
            copyAllBtn.type = 'button';
            copyAllBtn.id = COPY_ALL_BTN_ID;
            copyAllBtn.className = 'hero-sync-action-btn';
            copyAllBtn.textContent = 'Копировать все ошибки';
            copyAllBtn.addEventListener('click', () => {
                const text = formatAllErrors(state.sections, state.mainInfo);
                copyTextToClipboard(text).then(() => flashCopied(copyAllBtn, 'Копировать все ошибки'));
            });
            actionsWrap.appendChild(copyAllBtn);
        }

        if (okSections.length > 0 || hasIssues) {
            const allExpandable = [...issueSections, ...okSections];
            const hasCollapsed = allExpandable.some((s) => !state.expandedIds.has(s.id));

            const toggleOkBtn = document.createElement('button');
            toggleOkBtn.type = 'button';
            toggleOkBtn.id = TOGGLE_OK_BTN_ID;
            toggleOkBtn.className = 'hero-sync-action-btn';
            toggleOkBtn.textContent = hasCollapsed ? 'Развернуть все' : 'Свернуть ОК';
            toggleOkBtn.addEventListener('click', () => {
                if (hasCollapsed) {
                    allExpandable.forEach((s) => state.expandedIds.add(s.id));
                } else {
                    okSections.forEach((s) => state.expandedIds.delete(s.id));
                    issueSections.forEach((s) => state.expandedIds.add(s.id));
                }
                isSelfUpdating = true;
                renderDashboard(root, mainWrap);
                isSelfUpdating = false;
            });
            actionsWrap.appendChild(toggleOkBtn);
        }

        summaryBar.append(filtersWrap, actionsWrap);
        fragment.appendChild(summaryBar);

        // Зона 1: Требуют внимания
        const visibleIssues = issueSections.filter((s) => {
            if (state.activeFilter === FILTER_ALL) return true;
            return s.status === state.activeFilter;
        });

        const showIssuesZone =
            visibleIssues.length > 0 || (state.activeFilter === FILTER_ALL && !hasIssues);

        if (showIssuesZone) {
            const zone = document.createElement('div');
            zone.className = 'hero-sync-zone hero-sync-zone-issues';

            if (!hasIssues && state.activeFilter === FILTER_ALL) {
                const banner = document.createElement('div');
                banner.className = 'hero-sync-all-ok-banner';
                banner.textContent = '✓ Ошибок синхронизации не обнаружено';
                zone.appendChild(banner);
            } else {
                const zHead = document.createElement('div');
                zHead.className = 'hero-sync-zone-header';

                const zTitle = document.createElement('span');
                zTitle.className = 'hero-sync-zone-title';
                zTitle.textContent = 'Требуют внимания';

                const zCount = document.createElement('span');
                zCount.className = `hero-sync-zone-count ${counts.critical > 0 ? 'is-critical' : 'is-warn'}`;
                zCount.textContent = String(visibleIssues.length);

                zHead.append(zTitle, zCount);
                zone.appendChild(zHead);

                const grid = document.createElement('div');
                grid.className = `hero-sync-issues-grid ${visibleIssues.length === 1 ? 'is-single' : ''}`;
                visibleIssues.forEach((section) => {
                    grid.appendChild(createIssueCard(section, state, onToggleExpand));
                });
                zone.appendChild(grid);
            }

            fragment.appendChild(zone);
        }

        // Зона 2: Остальные разделы (Успешные + Пропущенные)
        const visibleOk = okSections.filter(
            () => state.activeFilter === FILTER_ALL || state.activeFilter === FILTER_OK
        );
        const visibleSkipped = skippedSections.filter(
            () => state.activeFilter === FILTER_ALL || state.activeFilter === FILTER_SKIPPED
        );

        if (visibleOk.length > 0 || visibleSkipped.length > 0) {
            const zone = document.createElement('div');
            zone.className = 'hero-sync-zone hero-sync-zone-other';

            const zHead = document.createElement('div');
            zHead.className = 'hero-sync-zone-header';

            const zTitle = document.createElement('span');
            zTitle.className = 'hero-sync-zone-title';
            if (state.activeFilter === FILTER_OK) zTitle.textContent = 'Успешно';
            else if (state.activeFilter === FILTER_SKIPPED) zTitle.textContent = 'Пропущено';
            else zTitle.textContent = 'Остальные разделы';

            const zCount = document.createElement('span');
            zCount.className = 'hero-sync-zone-count';
            zCount.textContent = String(visibleOk.length + visibleSkipped.length);

            zHead.append(zTitle, zCount);
            zone.appendChild(zHead);

            if (visibleOk.length > 0) {
                const okGrid = document.createElement('div');
                okGrid.className = 'hero-sync-ok-grid';
                visibleOk.forEach((section) => {
                    okGrid.appendChild(createOkCard(section, state, onToggleExpand));
                });
                zone.appendChild(okGrid);
            }

            if (visibleSkipped.length > 0) {
                const skipGrid = document.createElement('div');
                skipGrid.className = 'hero-sync-skipped-grid';
                visibleSkipped.forEach((section) => {
                    skipGrid.appendChild(createSkippedCard(section));
                });
                zone.appendChild(skipGrid);
            }

            fragment.appendChild(zone);
        }

        dashboard.replaceChildren(fragment);
    }

    function refresh(root) {
        if (isSelfUpdating) return;
        isSelfUpdating = true;
        try {
            root.classList.add(ROOT_CLASS);
            ensureToggleButton(root);
            applyMode(root);

            const { mainWrap, rawContainer, sectionWrappers } = findMainAndRawSections(root);
            if (!mainWrap) return;

            if (rawContainer) {
                rawContainer.classList.add(RAW_SECTIONS_CLASS);
            } else {
                sectionWrappers.forEach((el) => el.classList.add(RAW_SECTIONS_CLASS));
            }

            state.mainInfo = enhanceMainCard(mainWrap);
            state.sections = sectionWrappers.map((wrap, idx) => parseSectionWrapper(wrap, idx));

            state.sections.forEach((s) => {
                if (!state.initializedIds.has(s.id)) {
                    state.initializedIds.add(s.id);
                    if (s.status === FILTER_CRITICAL || s.status === FILTER_ERROR) {
                        state.expandedIds.add(s.id);
                    }
                }
            });

            renderDashboard(root, mainWrap);
        } finally {
            isSelfUpdating = false;
        }
    }

    function scheduleRefresh(root) {
        if (isSelfUpdating || rafId) return;
        rafId = requestAnimationFrame(() => {
            rafId = 0;
            refresh(root);
        });
    }

    waitForElement('.viewTableWrapper table.detail-view', () => {
        const root = findSyncRoot();
        if (!root) return;

        refresh(root);

        if (observer) observer.disconnect();
        observer = new MutationObserver((mutations) => {
            if (isSelfUpdating) return;
            const relevant = mutations.some((m) => {
                const targetEl = m.target instanceof Element ? m.target : m.target.parentElement;
                return !targetEl?.closest(`.${DASHBOARD_CLASS}`);
            });
            if (relevant) {
                scheduleRefresh(root);
            }
        });
        observer.observe(root, { childList: true, subtree: true });
    });

    registerDebugState('syncView', () => ({
        compact,
        activeFilter: state.activeFilter,
        counts: getCounts(state.sections),
        sectionsTotal: state.sections.length,
        mainRowsCount: state.mainInfo.rowsCount,
        pageHeight: document.documentElement.scrollHeight,
    }));

    return true;
}
