import { registerDebugState } from '../utils/debug.js';
import { waitForElement } from '../utils/dom.js';
import { addStyle } from '../utils/gm.js';

const STORAGE_KEY = 'hero-study-dark-mode';
const DARK_CLASS = 'hero-dark-mode';
const TOGGLE_BTN_ID = 'hero-dark-mode-toggle';
const PRINT_PATH_RE = /\/print(?:\/|$|\?)/i;
const DOC_PREVIEW_PATH_RE = /\/transcript-view(?:\/|$|\?)/i;

const MOON_ICON_SVG = `
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
</svg>`.trim();

const SUN_ICON_SVG = `
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="4.5"></circle>
    <line x1="12" y1="2.5" x2="12" y2="5"></line>
    <line x1="12" y1="19" x2="12" y2="21.5"></line>
    <line x1="4.93" y1="4.93" x2="6.7" y2="6.7"></line>
    <line x1="17.3" y1="17.3" x2="19.07" y2="19.07"></line>
    <line x1="2.5" y1="12" x2="5" y2="12"></line>
    <line x1="19" y1="12" x2="21.5" y2="12"></line>
    <line x1="4.93" y1="19.07" x2="6.7" y2="17.3"></line>
    <line x1="17.3" y1="6.7" x2="19.07" y2="4.93"></line>
</svg>`.trim();

function isDarkEnabled() {
    try {
        return localStorage.getItem(STORAGE_KEY) === '1';
    } catch (_) {
        return false;
    }
}

function saveDarkEnabled(enabled) {
    try {
        localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
    } catch (_) {
        // Игнорируем ошибку доступа к localStorage
    }
}

function buildStyles() {
    const D = `html.${DARK_CLASS}`;

    return `
@media screen {
    /* Кнопка переключения ночного режима в шапке выдвижного меню (видна в обеих темах) */
    #${TOGGLE_BTN_ID} {
        display: none;
        align-items: center;
        justify-content: center;
        width: 54px;
        height: 54px;
        padding: 0;
        margin: 0;
        border-radius: 6px;
        border: 1px solid #2b3545;
        background: transparent;
        color: #8e99ab;
        cursor: pointer;
        box-sizing: border-box;
        flex-shrink: 0;
        transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }

    .sidenav.show-menu #${TOGGLE_BTN_ID} {
        display: inline-flex;
    }

    #${TOGGLE_BTN_ID}:hover {
        background: rgba(255, 255, 255, 0.06);
        border-color: #465772;
        color: #ffffff;
    }

    #${TOGGLE_BTN_ID}:focus-visible {
        outline: 2px solid #6ea8fe;
        outline-offset: 2px;
    }

    #${TOGGLE_BTN_ID}.is-active {
        background: rgba(45, 103, 196, 0.22);
        border-color: #3f5578;
        color: #ffd166;
    }

    #${TOGGLE_BTN_ID}.is-active:hover {
        background: rgba(45, 103, 196, 0.34);
        border-color: #5473a3;
        color: #ffe08a;
    }

    #${TOGGLE_BTN_ID} svg {
        display: block;
        width: 20px;
        height: 20px;
        pointer-events: none;
    }

    .sidenav.show-menu .simplebar-content .sidenav-header,
    .sidenav.show-menu .sidenav-header {
        grid-template-columns: auto 1fr auto 170px !important;
        column-gap: 10px !important;
    }

    .sidenav.show-menu .simplebar-content .sidenav-header .current_time,
    .sidenav.show-menu .sidenav-header .current_time {
        margin-left: 2px !important;
    }

    .sidenav .sidenav-header .search-block {
        grid-column: 1 / -1 !important;
    }

    @media screen and (max-width: 1367px) {
        .sidenav.show-menu .simplebar-content .sidenav-header,
        .sidenav.show-menu .sidenav-header {
            grid-template-columns: auto 1fr auto 113px !important;
            column-gap: 8px !important;
        }

        #${TOGGLE_BTN_ID} {
            width: 36px;
            height: 36px;
        }

        #${TOGGLE_BTN_ID} svg {
            width: 17px;
            height: 17px;
        }
    }

    /* Палитра графитовой тёмной темы в тон штатному сайдбару (#1b212b) */
    ${D} {
        color-scheme: dark;
        --hero-dm-bg: #13171e;
        --hero-dm-surface: #1b212b;
        --hero-dm-surface-alt: #222936;
        --hero-dm-surface-hover: #293242;
        --hero-dm-input-bg: #151921;
        --hero-dm-border: #2b3545;
        --hero-dm-border-subtle: #242d3b;
        --hero-dm-text: #e4ebf5;
        --hero-dm-text-secondary: #b8c4d6;
        --hero-dm-text-muted: #8e99ab;
        --hero-dm-link: #6ea8fe;
        --hero-dm-link-hover: #9ec5fe;
        --hero-dm-accent: #2d67c4;
        --hero-dm-accent-hover: #3b78db;
        /* ng-select (Angular-модули) */
        --ng-select-bg: #151921;
        --ng-select-border: #2b3545;
        --ng-select-primary-text: #e4ebf5;
        --ng-select-value-text: #e4ebf5;
        --ng-select-placeholder: #8e99ab;
        --ng-select-dropdown-bg: #1b212b;
        --ng-select-dropdown-border: #2b3545;
        --ng-select-selected: #222936;
        --ng-select-selected-text: #6ea8fe;
        --ng-select-marked: #293242;
        --ng-select-marked-text: #ffffff;
        --ng-select-disabled-text: #5e6a7d;
        --ng-select-dropdown-optgroup-text: #8e99ab;
        --ng-select-dropdown-optgroup-marked: #b8c4d6;
        --ng-select-dropdown-option-bg: #1b212b;
        --ng-select-dropdown-option-text: #e4ebf5;
        --ng-select-dropdown-option-disabled: #5e6a7d;
        --ng-select-border-lighter: #2b3545;
        /* Angular Material expansion-panel */
        --mat-expansion-container-background-color: #1b212b;
        --mat-expansion-container-text-color: #e4ebf5;
        --mat-expansion-header-text-color: #e4ebf5;
        --mat-expansion-header-description-color: #b8c4d6;
        --mat-expansion-header-indicator-color: #8e99ab;
        --mat-expansion-header-hover-state-layer-color: rgba(255, 255, 255, 0.06);
        --mat-expansion-header-focus-state-layer-color: rgba(255, 255, 255, 0.08);
        --mat-expansion-actions-divider-color: #2b3545;
    }

    /* Базовый каркас и типографика */
    ${D},
    ${D} body {
        background-color: var(--hero-dm-bg) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .page-content {
        background-color: var(--hero-dm-bg) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} footer::before {
        background-color: var(--hero-dm-bg) !important;
    }

    ${D} nav {
        background-color: var(--hero-dm-surface) !important;
        border-bottom: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .content-page-navigations {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .horizontal-line {
        background-color: var(--hero-dm-border) !important;
    }

    ${D} h1,
    ${D} h2,
    ${D} h3,
    ${D} h4,
    ${D} h5,
    ${D} h6 {
        color: var(--hero-dm-text) !important;
    }

    ${D} .page-content a:not(.create-btn):not(.btn):not(.scoring_status_container):not(.hero-nav-btn):not(.values-item__btn-edit),
    ${D} .modal a:not(.create-btn):not(.btn) {
        color: var(--hero-dm-link);
    }

    ${D} .page-content a:not(.create-btn):not(.btn):not(.scoring_status_container):not(.hero-nav-btn):not(.values-item__btn-edit):hover,
    ${D} .modal a:not(.create-btn):not(.btn):hover {
        color: var(--hero-dm-link-hover);
    }

    ${D} .page-content .menu-top .breadcrumb li a,
    ${D} .page-content .menu-top .breadcrumb li::after {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .page-content .menu-top .breadcrumb li.active {
        color: var(--hero-dm-link) !important;
    }

    ${D} .summary,
    ${D} .gridView--info,
    ${D} .gridView--info div,
    ${D} .gridView--info span {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .gridView--info i {
        color: var(--hero-dm-link) !important;
    }

    ${D} .count-learner-info,
    ${D} .count-learner-info2,
    ${D} .count-learner-info3 {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .count-learner-info i,
    ${D} .count-learner-info2 i,
    ${D} .count-learner-info3 i {
        color: var(--hero-dm-link) !important;
    }

    /* Верхняя панель: логотип, иконки, меню профиля и уведомления */
    ${D} a.header--logo.header-logo-svg svg path[fill="#003B60"],
    ${D} a.header--logo.header-logo-svg svg path[fill="#003b60"] {
        fill: #e2ebf6 !important;
    }

    ${D} a.header--logo.header-logo-svg svg path[fill="#2492CB"],
    ${D} a.header--logo.header-logo-svg svg path[fill="#2492cb"] {
        fill: #4da8e0 !important;
    }

    ${D} a.header--settings-notifications svg path[fill="#111112"],
    ${D} a.header--settings-notifications svg path[fill="#111"] {
        fill: #c8d3e3 !important;
    }

    ${D} .header--settings-emails img,
    ${D} .message-block__icon,
    ${D} .technical-support__icon {
        filter: brightness(0) invert(0.84) !important;
    }

    ${D} .header--backside,
    ${D} .header--backside span,
    ${D} .header--backside i {
        color: var(--hero-dm-link) !important;
    }

    ${D} .header--backside:hover,
    ${D} .header--backside:hover span,
    ${D} .header--backside:hover i {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .header--settings-user-name .user-name-text,
    ${D} .header--settings-user-name span {
        color: var(--hero-dm-text) !important;
    }

    ${D} .header--settings-user-name span:last-child {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .header--settings-user-photo {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .header--settings.open-modal-notifications .header--settings-notifications::after {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .modal-menu,
    ${D} .header--settings-modal-menu,
    ${D} .sidenav-footer .settings--dropdown {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .modal-menu a,
    ${D} .header--settings-modal-menu a,
    ${D} .sidenav-footer .settings--dropdown a {
        color: var(--hero-dm-text) !important;
    }

    ${D} .modal-menu a:hover,
    ${D} .header--settings-modal-menu a:hover,
    ${D} .sidenav-footer .settings--dropdown a:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        background-image: none !important;
        color: #ffffff !important;
    }

    ${D} .single-notification-modal .notifications-top,
    ${D} .notifications-settings,
    ${D} .single-notification-modal .comment img {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .single-notification-modal .notifications-top h1,
    ${D} .notifications-settings p {
        color: var(--hero-dm-text) !important;
    }

    ${D} .notifications-tabs {
        background-color: var(--hero-dm-surface) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .notifications-tab {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .notifications-tab path {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} .notifications-tab:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
        color: #ffffff !important;
    }

    ${D} .notifications-tab:hover .notifications__count,
    ${D} .notifications-tab.active .notifications__count {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .text-tooltip {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} #search-left-menu,
    ${D} #search-table-flexbox {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.5) !important;
    }

    ${D} #search-left-menu a,
    ${D} #search-table-flexbox a {
        color: var(--hero-dm-text) !important;
    }

    ${D} #search-left-menu a:hover,
    ${D} #search-left-menu .simplebar-content > a:hover,
    ${D} #search-table-flexbox a:hover,
    ${D} #search-table-flexbox .simplebar-content > a:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        background-image: none !important;
        color: #ffffff !important;
    }

    ${D} .search-block::after,
    ${D} .search-block-table-flexbox::after,
    ${D} #invoFilterSelect2::before,
    ${D} #invoFilterSelect::before {
        border-color: var(--hero-dm-surface) transparent transparent !important;
    }

    /* Главная страница «Навигация» (/ru) */
    ${D} .grid-menu-block,
    ${D} .favourite__container {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.25) !important;
    }

    ${D} .grid-menu-block-title,
    ${D} .favourite-tile__title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .grid-menu-block-list-menu li a {
        color: var(--hero-dm-link) !important;
    }

    ${D} .grid-menu-block-list-menu li a:hover {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .grid-menu-block img {
        opacity: 0.85;
    }

    /* Таблицы, GridView, DetailView */
    ${D} .grid-view table,
    ${D} table.table,
    ${D} table.table.fixed,
    ${D} table.detail-view,
    ${D} table.table-info,
    ${D} #exportGrid table {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .grid-view table thead tr td,
    ${D} .grid-view table thead tr th,
    ${D} table.table thead tr th,
    ${D} table.table thead tr td,
    ${D} table.table.fixed thead tr th,
    ${D} table.table.fixed thead tr td,
    ${D} #exportGrid table thead,
    ${D} #exportGrid table tfoot,
    ${D} table.table-info > thead,
    ${D} table.table-info thead,
    ${D} table.table-info thead tr {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .grid-view table thead th a,
    ${D} .grid-view table thead td a {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .grid-view table thead th a:hover,
    ${D} .grid-view table thead td a:hover {
        color: #ffffff !important;
    }

    ${D} .grid-view table tbody tr,
    ${D} table.table tbody tr,
    ${D} table.detail-view > tbody > tr,
    ${D} table.table-info .tr-header,
    ${D} table.table-info tbody tr:nth-child(2n),
    ${D} #exportGrid table tbody tr:nth-child(2n),
    ${D} .tr-bg-line {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .grid-view table tbody tr:nth-child(even),
    ${D} .report-style-grid .grid-view table tbody tr:nth-child(2n+1),
    ${D} #exportGrid table tbody tr:nth-child(2n+1),
    ${D} table.table-info tbody tr,
    ${D} .table-striped > tbody > tr:nth-of-type(odd) {
        background-color: #1f2632 !important;
    }

    ${D} .grid-view table tbody tr td,
    ${D} table.table tbody tr td,
    ${D} table.table-bordered > thead > tr > th,
    ${D} table.table-bordered > tbody > tr > th,
    ${D} table.table-bordered > thead > tr > td,
    ${D} table.table-bordered > tbody > tr > td {
        border-color: var(--hero-dm-border-subtle) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .grid-view table tbody tr:hover,
    ${D} .grid-view table tbody tr:hover > td,
    ${D} .click-able-row:hover .tr-bg-line,
    ${D} .click-able-row:hover td {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .detail-view > tbody > tr > th,
    ${D} .detail-view .view-header,
    ${D} .table-col-item .tcol-th {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .detail-view > tbody > tr > td,
    ${D} .detail-view .view-value,
    ${D} .table-col-item .tcol-tr {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .table-flexbox {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .grid-row.table-flexbox-header {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .scoring_status_container {
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4) !important;
    }

    ${D} .not-click-able,
    ${D} .scoring_container {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .event-check-row {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid #3c4d66 !important;
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.58) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .event-check-row #showRow,
    ${D} .event-check-row #selectedRowText {
        color: var(--hero-dm-text) !important;
    }

    ${D} .event-check-row #selectedRow {
        color: var(--hero-dm-link) !important;
        font-weight: 700;
    }

    ${D} .event-check-row #showRow .icon-wrapper {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .event-check-row #showRow .icon-wrapper:hover {
        background-color: rgba(110, 168, 254, 0.28) !important;
        color: #ffffff !important;
    }

    ${D} .event-check-row .create-btn:not(.delete) {
        background-color: rgba(255, 255, 255, 0.04) !important;
        border-color: transparent !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .event-check-row .create-btn:not(.delete):hover {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
        color: #ffffff !important;
    }

    ${D} .event-check-row .create-btn.delete {
        background-color: transparent !important;
        border-color: transparent !important;
    }

    ${D} .event-check-row .create-btn.delete:hover {
        background-color: #3d2124 !important;
        border-color: #9b4242 !important;
    }

    /* Формы, поля ввода, чекбоксы, Select2, фильтры и календари */
    ${D} .form-control,
    ${D} .page-content input[type="text"]:not(.ng-input),
    ${D} .page-content input[type="email"],
    ${D} .page-content input[type="password"],
    ${D} .page-content input[type="number"],
    ${D} .page-content input[type="search"],
    ${D} .page-content input[type="date"],
    ${D} .page-content textarea,
    ${D} .page-content select,
    ${D} .modal input[type="text"]:not(.ng-input),
    ${D} .modal input[type="email"],
    ${D} .modal input[type="password"],
    ${D} .modal input[type="number"],
    ${D} .modal input[type="search"],
    ${D} .modal textarea,
    ${D} .modal select,
    ${D} #filterInputcount_gpa_type,
    ${D} .search-block-table-flexbox #input-table-flexbox {
        background-color: var(--hero-dm-input-bg) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .form-group .form-control:read-only,
    ${D} .page-content input:read-only,
    ${D} .page-content textarea:read-only {
        background-color: #191f29 !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .form-control:focus,
    ${D} .page-content input:focus,
    ${D} .page-content textarea:focus,
    ${D} .modal input:focus,
    ${D} .modal textarea:focus {
        border-color: #4b83e0 !important;
        box-shadow: 0 0 0 2px rgba(75, 131, 224, 0.25) !important;
    }

    ${D} .form-control::placeholder,
    ${D} .page-content input::placeholder,
    ${D} .page-content textarea::placeholder,
    ${D} .modal input::placeholder,
    ${D} .modal textarea::placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} label,
    ${D} .control-label {
        color: var(--hero-dm-text-secondary);
    }

    ${D} .field-radio::before,
    ${D} .field-radio.endpoint-checkbox:checked::before,
    ${D} .schedule-row .field-radio.endpoint-checkbox:checked::before,
    ${D} .checkbox::before,
    ${D} .checkbox:disabled::before,
    ${D} .checkbox-radio:checked + label::before,
    ${D} .checkbox-radio:not(:checked) + label::before {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: #465772 !important;
    }

    ${D} .checked-radio-select .form-control label {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .switch-checkbox-block .switch-checkbox:not(checked) + label::after {
        background-color: #d6e0ee !important;
    }

    /* Select2 вне шапки сайдбара (внутри .sidenav-header уже родная тёмная стилизация) */
    ${D} .page-content .select2-container--default .select2-selection,
    ${D} .page-content .select2-container--bootstrap .select2-selection,
    ${D} .page-content .select2-container--krajee .select2-selection,
    ${D} .page-content .select2-container--krajee-bs3 .select2-selection,
    ${D} .page-content .select2-container--material .select2-selection,
    ${D} .modal .select2-container--default .select2-selection,
    ${D} .modal .select2-container--bootstrap .select2-selection,
    ${D} .modal .select2-container--krajee .select2-selection,
    ${D} .modal .select2-container--krajee-bs3 .select2-selection,
    ${D} .modal .select2-container--material .select2-selection {
        background-color: var(--hero-dm-input-bg) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-selection--multiple .select2-search--inline .select2-search__field,
    ${D} .select2-container--krajee .select2-selection--multiple .select2-search--inline .select2-search__field,
    ${D} .select2-container--default .select2-selection--multiple .select2-search--inline .select2-search__field,
    ${D} .select2-container--bootstrap .select2-selection--multiple .select2-search--inline .select2-search__field {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-selection--multiple .select2-selection__choice,
    ${D} .select2-container--krajee .select2-selection--multiple .select2-selection__choice,
    ${D} .select2-container--default .select2-selection--multiple .select2-selection__choice,
    ${D} .select2-container--bootstrap .select2-selection--multiple .select2-selection__choice,
    ${D} .quiz-index .select2-container--krajee .select2-selection--multiple .select2-selection__choice,
    ${D} .quiz-index .select2-container--krajee-bs3 .select2-selection--multiple .select2-selection__choice {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-selection--multiple .select2-selection__choice__remove,
    ${D} .select2-container--krajee .select2-selection--multiple .select2-selection__choice__remove,
    ${D} .select2-container--default .select2-selection--multiple .select2-selection__choice__remove,
    ${D} .select2-container--bootstrap .select2-selection--multiple .select2-selection__choice__remove,
    ${D} .select2-container--krajee-bs3 .select2-selection__clear {
        color: var(--hero-dm-text-muted) !important;
        text-shadow: none !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-selection--multiple .select2-selection__choice__remove:hover,
    ${D} .select2-container--krajee .select2-selection--multiple .select2-selection__choice__remove:hover,
    ${D} .select2-container--default .select2-selection--multiple .select2-selection__choice__remove:hover,
    ${D} .select2-container--bootstrap .select2-selection--multiple .select2-selection__choice__remove:hover,
    ${D} .select2-container--krajee-bs3 .select2-selection__clear:hover {
        color: #ff8a80 !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-selection--single .select2-selection__arrow {
        border-left-color: var(--hero-dm-border) !important;
    }

    ${D} .page-content .select2-selection__rendered,
    ${D} .modal .select2-selection__rendered {
        color: var(--hero-dm-text) !important;
    }

    ${D} .page-content .select2-selection__placeholder,
    ${D} .modal .select2-selection__placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .select2-container .select2-dropdown,
    ${D} .select2-container--bootstrap .select2-dropdown::before,
    ${D} .select2-results,
    ${D} .select2-container--default .select2-results__options,
    ${D} .select2-container--material .select2-results__options,
    ${D} .select2-container.select2-container--default .select2-results > ul {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .select2-container .select2-search__field {
        background-color: var(--hero-dm-input-bg) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-search--dropdown .select2-search__field {
        background-image: none !important;
        background-color: var(--hero-dm-input-bg) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .select2-results__option,
    ${D} .select2-container--krajee-bs3 li.select2-results__option,
    ${D} .select2-container--krajee-bs3 .select2-results__option[aria-selected] {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-results__group {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
        text-shadow: none !important;
    }

    ${D} .select2-container--krajee-bs3 .select2-results__option[aria-disabled="true"],
    ${D} .select2-container--krajee-bs3 .select2-results__option.loading-results,
    ${D} .select2-container--krajee-bs3 .load-more {
        background-color: var(--hero-dm-surface) !important;
        background-image: none !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .select2-container--default .select2-results__option[aria-selected="true"],
    ${D} .select2-container--material .select2-results__option[aria-selected="true"],
    ${D} .select2-container--bootstrap .select2-results__option[aria-selected="true"],
    ${D} .select2-container--krajee .select2-results__option[aria-selected="true"],
    ${D} .select2-container--krajee-bs3 .select2-results__option[aria-selected="true"],
    ${D} .select2-container--krajee-bs3 .select2-results__option.select2-results__option--selected {
        background-color: var(--hero-dm-surface-alt) !important;
        background-image: none !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} .select2-container .select2-results__option--highlighted[aria-selected],
    ${D} .select2-container .select2-results__option--highlighted,
    ${D} .select2-container--krajee-bs3 .select2-results__option--highlighted[aria-selected],
    ${D} .customSelectPage .select2-dropdown .select2-results ul li.select2-results__option--highlighted,
    ${D} .options li:hover {
        background-color: var(--hero-dm-accent) !important;
        background-image: none !important;
        color: #ffffff !important;
    }

    ${D} #invoDropListColumn,
    ${D} .invoDrop > ul,
    ${D} .invo-filter-wrap > .filter-result-column .invo-filter-select,
    ${D} #invoFilterSelect2,
    ${D} #invoFilterSelect,
    ${D} .bootstrap-datetimepicker-widget,
    ${D} .daterangepicker,
    ${D} .ui-autocomplete.ui-menu {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} #invoDropListColumn li,
    ${D} #invoDropListColumn label,
    ${D} .invoDrop > ul li,
    ${D} .invo-filter-select li,
    ${D} .invo-filter-select li a,
    ${D} .ui-autocomplete .ui-menu-item,
    ${D} .daterangepicker td,
    ${D} .daterangepicker th {
        color: var(--hero-dm-text) !important;
    }

    ${D} .invo-filter-select li:hover,
    ${D} .invo-filter-wrap > .filter-result-column .invo-filter-select li:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        background-image: none !important;
        color: #ffffff !important;
    }

    ${D} .ui-autocomplete .ui-menu-item-wrapper.ui-state-active,
    ${D} .bootstrap-datetimepicker-widget table td:hover,
    ${D} .daterangepicker td.available:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} .daterangepicker .calendar-table {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
    }

    /* Кнопки, дропдауны, вкладки, пагинация */
    ${D} .create-btn,
    ${D} .btn-group button,
    ${D} .export-btn,
    ${D} .import-button,
    ${D} .import-report-button {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .create-btn:hover,
    ${D} .btn-group button:hover,
    ${D} .export-btn:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
        color: #ffffff !important;
    }

    ${D} .create-btn.add,
    ${D} .create-btn.reset {
        background-color: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .create-btn.add:hover,
    ${D} .create-btn.add:focus,
    ${D} .create-btn.reset:hover,
    ${D} .create-btn.reset:focus,
    ${D} .create-btn.search:hover,
    ${D} .create-btn.save:hover {
        background-color: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
        color: #ffffff !important;
    }

    ${D} .create-btn.delete {
        color: #ff8a80 !important;
        border-color: #5b3033 !important;
    }

    ${D} .create-btn.delete:hover {
        background-color: #3d2124 !important;
        border-color: #9b4242 !important;
        color: #ffb3ad !important;
    }

    ${D} .action-select-wrapper.custom-group,
    ${D} .action-select-wrapper .action-select-dropdown,
    ${D} .action-select-wrapper .action-select-dropdown::before,
    ${D} .action-select-dropdown,
    ${D} .btn-group .dropdown-menu,
    ${D} .btn-group .dropdown-menu li.icon-triangle,
    ${D} .btn-dropdown > ul,
    ${D} .btn-dropdown > ul::before {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .action-select,
    ${D} .action-select-dropdown a,
    ${D} .dropdown-menu > li > a,
    ${D} .btn-dropdown > ul a {
        color: var(--hero-dm-text) !important;
    }

    ${D} .action-select-dropdown li:hover,
    ${D} .action-select-wrapper .action-select-dropdown li a:hover,
    ${D} .action-select-wrapper .action-select-dropdown li a:focus,
    ${D} .action-select-wrapper .action-select-dropdown li button:hover,
    ${D} .dropdown-menu > li > a:hover,
    ${D} .btn-group .dropdown-menu li a:hover,
    ${D} .btn-dropdown > ul li:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        background-image: none !important;
        color: #ffffff !important;
    }

    ${D} .action-select-btn {
        background-color: rgba(110, 168, 254, 0.2) !important;
        filter: invert(0.88) hue-rotate(180deg) !important;
    }

    ${D} .col-filter {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .nav-tabs {
        background-color: var(--hero-dm-surface) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .nav-tabs > li > a {
        color: var(--hero-dm-text-secondary) !important;
        border-color: transparent !important;
    }

    ${D} .nav-tabs > li > a:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} .nav-tabs > li.active > a,
    ${D} .nav-tabs > li.active > a:hover,
    ${D} .nav-tabs > li.active > a:focus {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) var(--hero-dm-border) transparent !important;
    }

    ${D} .pagination > li > a,
    ${D} .pagination > li > span {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .pagination > li > a:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} .pagination > li.disabled > span,
    ${D} .pagination > li.disabled > a {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border-subtle) !important;
        color: #5e6a7d !important;
    }

    ${D} .pagination > li.active > a,
    ${D} .pagination > li.active > span {
        background-color: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    /* Модальные окна, алерты, поповеры */
    ${D} .modal-content,
    ${D} .modal-container,
    ${D} .modal-dialog-license__modal-content,
    ${D} .download-report-modal,
    ${D} .popover,
    ${D} .popover-content {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .modal-header,
    ${D} .modal-footer {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .modal-body {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .modal-header .close,
    ${D} .alert .close {
        color: var(--hero-dm-text-muted) !important;
        text-shadow: none !important;
        opacity: 0.85 !important;
    }

    ${D} .alert,
    ${D} .notification-box > .notification-alert {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    /* Карточки, аккордеоны, учебные планы, чаты, графики */
    ${D} .viewTableWrapper--title,
    ${D} .viewTableWrapper--form,
    ${D} .viewTableWrapper--content,
    ${D} .viewTableWrapper--footer,
    ${D} .main-info-block,
    ${D} .main-info-block--list li,
    ${D} .form.update,
    ${D} .chart-box,
    ${D} .chart-title,
    ${D} .chartjs-tooltip,
    ${D} div.google-visualization-tooltip,
    ${D} .file-preview,
    ${D} .crm-scoring-result,
    ${D} .general-accordion,
    ${D} .general-accordion__content,
    ${D} .accordion--set > a,
    ${D} .accordion--content,
    ${D} .accordion--content > .accordion--item,
    ${D} .content__bottom,
    ${D} .dd-list .dd-item .dd3-content,
    ${D} .parent_item,
    ${D} .child_item,
    ${D} .parent_wrapper,
    ${D} .control_module,
    ${D} .quiz-index-content .quiz-left-filter-visual,
    ${D} .quiz-type-search,
    ${D} .quiz-question-block,
    ${D} .chat-default-container__left,
    ${D} .chat-default-container__right,
    ${D} .full-semester .semester-period,
    ${D} .full-semester .semester-period-content-item,
    ${D} .full-semester .item-semester,
    ${D} .full-semester .item-semester .item-semester__header,
    ${D} .full-semester .item-semester-show,
    ${D} .learner-curriculum .semester-period,
    ${D} .learner-curriculum.all-list .content-table,
    ${D} .learner-curriculum.all-list .content-table-list,
    ${D} .toggle-variant-learner-curriculum__semester,
    ${D} .toggle-variant-learner-curriculum__allList,
    ${D} .table-import,
    ${D} .academic-calendar .academic-calendar__header {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .dd-list .dd-list li .dd3-content,
    ${D} .level1 .child_item .parent_wrapper,
    ${D} .level2 .child_item .parent_wrapper,
    ${D} .level3 .child_item .parent_wrapper,
    ${D} .general-accordion__content.collapsed,
    ${D} .full-semester .semester-period-content-list__not,
    ${D} .full-semester .semester-period-content-list .header-table,
    ${D} .full-semester .content-table,
    ${D} .full-semester .content-table .edit-educations,
    ${D} .full-semester .content-table .content-table-list,
    ${D} .full-semester .header-table,
    ${D} .full-semester .header-table .header-table-list,
    ${D} .learner-curriculum .semester-period-content-list__not,
    ${D} .learner-curriculum .semester-period-content-list .header-table,
    ${D} .learner-curriculum .content-table,
    ${D} .learner-curriculum .content-table .edit-educations,
    ${D} .learner-curriculum .content-table .content-table-list,
    ${D} .learner-curriculum .header-table,
    ${D} .import-error-info .import-error-info-row-table-header,
    ${D} .import-error-info-row:nth-child(2n),
    ${D} .general-report-info__item,
    ${D} .general-report-info__position,
    ${D} .photo-report-visual__liner-position,
    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__info {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .chart-box {
        background-image: none !important;
    }

    ${D} .import-error-info-row:nth-child(2n+1),
    ${D} .photo-report-visual__block-left-photo,
    ${D} .photo-report-visual__block-right-photo {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .count-successful-import {
        background-color: #1f3320 !important;
        color: #9be9a8 !important;
    }

    ${D} .count-not-import {
        background-color: #362022 !important;
        color: #ff9c94 !important;
    }

    ${D} .loader-pagination {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    /* Элементы нашего userscript: ведомость */
    ${D} #hero-gb-compact-toggle {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} #hero-gb-compact-toggle:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-gb-compact-toggle.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} #hero-gb-compact-toggle.is-active:hover {
        background: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
    }

    ${D} #hero-gb-select-waiting,
    ${D} #hero-gb-select-zero-mark {
        background: var(--hero-dm-surface-alt) !important;
        border-color: #465772 !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} #hero-gb-select-waiting:hover:not(:disabled),
    ${D} #hero-gb-select-zero-mark:hover:not(:disabled) {
        background: #364459 !important;
        border-color: #5b6f8f !important;
        color: #ffffff !important;
    }

    ${D} #hero-gb-select-waiting.is-active,
    ${D} #hero-gb-select-zero-mark.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} #hero-gb-fill-absent-zero {
        background: var(--hero-dm-surface-alt) !important;
        border-color: #8f4438 !important;
        color: #f2a090 !important;
    }

    ${D} #hero-gb-fill-absent-zero:hover:not(:disabled) {
        background: #b83b20 !important;
        border-color: #d14124 !important;
        color: #ffffff !important;
    }

    ${D} #hero-gb-fill-absent-zero.is-done {
        background: #2e7d32 !important;
        border-color: #2e7d32 !important;
        color: #ffffff !important;
    }

    ${D} .gradebook-view input[name="mark"].hero-gb-mark-filled {
        border-color: #4caf50 !important;
        background-color: #1c3322 !important;
        box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.25) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table thead tr:first-child th,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr td {
        border-right-color: var(--hero-dm-border-subtle) !important;
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table thead tr:first-child th,
    ${D} .gradebook-view.hero-gb-compact .container-table table thead th[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table thead th[data-hero-col="learner_id"] {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table thead th[data-hero-col="mark"] {
        background-color: #213047 !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr td[data-hero-col="learner_id"] {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:nth-child(even),
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:nth-child(even) td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:nth-child(even) td[data-hero-col="learner_id"] {
        background-color: #1f2632 !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(:hover) td[data-hero-col="mark"] {
        background-color: rgba(110, 168, 254, 0.08) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:hover,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:hover td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:hover td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:hover td[data-hero-col="learner_id"] {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table th[data-hero-col="learner_id"],
    ${D} .gradebook-view.hero-gb-compact .container-table table td[data-hero-col="learner_id"] {
        box-shadow: 2px 0 6px -1px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table input[name="mark"] {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table input[name="mark"]:focus {
        border-color: #4b83e0 !important;
        box-shadow: 0 0 0 2px rgba(75, 131, 224, 0.25) !important;
    }

    /* Подсветка недопуска (РД < 50) в тёмном режиме */
    ${D} .gradebook-view .container-table table tbody tr.hero-gb-rd-fail,
    ${D} .gradebook-view .container-table table tbody tr.hero-gb-rd-fail > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:nth-child(even) > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:not(:hover) > td[data-hero-col="mark"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail > td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail > td[data-hero-col="learner_id"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:nth-child(even) > td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:nth-child(even) > td[data-hero-col="learner_id"] {
        background-color: #2f1b1f !important;
    }

    ${D} .gradebook-view .container-table table tbody tr.hero-gb-rd-fail:hover,
    ${D} .gradebook-view .container-table table tbody tr.hero-gb-rd-fail:hover > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:hover > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:hover > td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail:hover > td[data-hero-col="learner_id"] {
        background-color: #3b2025 !important;
    }

    ${D} .gradebook-view .container-table table tbody tr.hero-gb-rd-fail > td:first-child {
        box-shadow: inset 3px 0 0 #e05a40 !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr.hero-gb-rd-fail > td[data-hero-col="learner_id"]:first-child {
        box-shadow: inset 3px 0 0 #e05a40, 2px 0 6px -1px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .gradebook-view .container-table table tbody tr.hero-gb-rd-fail > td[data-hero-col="rd"] {
        color: #ff7b72 !important;
    }

    /* Элементы нашего userscript: страница ИУП */
    ${D} #hero-iup-compact-toggle {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} #hero-iup-compact-toggle:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-iup-compact-toggle.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} #hero-iup-compact-toggle.is-active:hover {
        background: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="left"] {
        border-left-color: var(--hero-dm-border) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="right"] {
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-first="1"] {
        border-top-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-last="1"] {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr > th {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr > td {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    @media (max-width: 1100px) {
        ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-iup-col="right"] {
            border-left-color: var(--hero-dm-border) !important;
        }
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-status-badge.is-active {
        background: rgba(46, 160, 67, 0.2) !important;
        border-color: rgba(63, 185, 80, 0.45) !important;
        color: #7ee787 !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-status-badge.is-muted {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr > td.hero-iup-sign-no {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr > td.hero-iup-sign-yes {
        color: #7ee787 !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .viewTableWrapper > table.detail-view > tbody > tr > td.hero-iup-cell-credits {
        color: #9ec5fe !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-main-header .hero-iup-main-title,
    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-extra-toolbar .hero-iup-extra-title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-extra-toolbar .hero-iup-extra-summary {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} #hero-iup-toggle-all-extra {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} #hero-iup-toggle-all-extra:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-extra-grid > div {
        background: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-acc-header {
        background: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-acc-header:hover {
        background: var(--hero-dm-surface-hover) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-extra-grid > div[data-hero-expanded="1"] > .hero-iup-acc-header {
        background: var(--hero-dm-surface-alt) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-acc-chevron {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-acc-count.is-empty {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-acc-count.is-filled {
        background: rgba(45, 103, 196, 0.28) !important;
        border-color: rgba(110, 168, 254, 0.45) !important;
        color: #9ec5fe !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .container-table table thead tr:first-child th,
    ${D} .individual-education-plan-view.hero-iup-compact .container-table table tbody tr td {
        border-right-color: var(--hero-dm-border-subtle) !important;
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .container-table table thead tr:first-child th,
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table thead th[data-hero-col="selection"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table thead th[data-hero-col="id"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table thead th[data-hero-col="name"] {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .container-table table tbody tr,
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr td[data-hero-col="selection"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr td[data-hero-col="id"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr td[data-hero-col="name"] {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .container-table table tbody tr:nth-child(even),
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr:nth-child(even) td[data-hero-col="selection"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr:nth-child(even) td[data-hero-col="id"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr:nth-child(even) td[data-hero-col="name"] {
        background-color: #1f2632 !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .container-table table tbody tr:hover,
    ${D} .individual-education-plan-view.hero-iup-compact .container-table table tbody tr:hover td,
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr:hover td[data-hero-col="selection"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr:hover td[data-hero-col="id"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table tbody tr:hover td[data-hero-col="name"] {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table th[data-hero-col="name"],
    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table.hero-iup-has-hscroll table td[data-hero-col="name"] {
        box-shadow: 2px 0 6px -1px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .subject-index .container-table table [data-hero-col="lecture"] .pps-type {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .individual-education-plan-view.hero-iup-compact .hero-iup-extra-grid .no-information-table-grid {
        color: var(--hero-dm-text-muted) !important;
    }

    /* Элементы нашего userscript: страница транскрипта */
    ${D} #hero-tr-compact-toggle {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} #hero-tr-compact-toggle:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-tr-compact-toggle.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} #hero-tr-compact-toggle.is-active:hover {
        background: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="left"] {
        border-left-color: var(--hero-dm-border) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="right"] {
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-first="1"] {
        border-top-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-last="1"] {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr > th {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr > td {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    @media (max-width: 1100px) {
        ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr[data-hero-tr-col="right"] {
            border-left-color: var(--hero-dm-border) !important;
        }
    }

    ${D} .transcript-view.hero-tr-compact .viewTableWrapper > table.detail-view > tbody > tr > td.hero-tr-cell-gpa {
        color: #9ec5fe !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-honors-badge.is-no {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-honors-badge.is-yes {
        background: rgba(245, 158, 11, 0.2) !important;
        border-color: rgba(252, 211, 77, 0.45) !important;
        color: #fcd34d !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-main-title,
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-summary {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} #hero-tr-toggle-all-extra {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} #hero-tr-toggle-all-extra:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-tr-toggle-meta {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} #hero-tr-toggle-meta:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-tr-toggle-meta.is-active {
        background: rgba(45, 103, 196, 0.24) !important;
        border-color: rgba(110, 168, 254, 0.5) !important;
        color: #9ec5fe !important;
    }

    ${D} #hero-tr-toggle-meta.is-active:hover {
        background: rgba(45, 103, 196, 0.34) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-card {
        background: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-acc-bar {
        background: var(--hero-dm-surface) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-acc-bar:hover {
        background: var(--hero-dm-surface-hover) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-card[data-hero-expanded="1"] > .hero-tr-acc-bar {
        background: var(--hero-dm-surface-alt) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-acc-toggle {
        color: var(--hero-dm-text) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-acc-chevron {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-count.is-empty {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-count.is-filled {
        background: rgba(45, 103, 196, 0.28) !important;
        border-color: rgba(110, 168, 254, 0.45) !important;
        color: #9ec5fe !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-acc-add {
        background: rgba(45, 103, 196, 0.2) !important;
        border-color: rgba(110, 168, 254, 0.5) !important;
        color: #9ec5fe !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-acc-add:hover {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table thead tr:first-child th,
    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr td {
        border-right-color: var(--hero-dm-border-subtle) !important;
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table thead tr:first-child th,
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table thead th[data-hero-col="selection"],
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table thead th[data-hero-sticky2="1"] {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr,
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table tbody tr td[data-hero-col="selection"],
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table tbody tr td[data-hero-sticky2="1"] {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr:nth-child(even),
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table tbody tr:nth-child(even) td[data-hero-col="selection"],
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table tbody tr:nth-child(even) td[data-hero-sticky2="1"] {
        background-color: #1f2632 !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr:hover,
    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr:hover td,
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table tbody tr:hover td[data-hero-col="selection"],
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table tbody tr:hover td[data-hero-sticky2="1"] {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table th[data-hero-sticky2="1"],
    ${D} .transcript-view.hero-tr-compact .hero-tr-extra-grid .container-table.hero-tr-has-hscroll table td[data-hero-sticky2="1"] {
        box-shadow: 2px 0 6px -1px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr td[data-hero-fail="1"],
    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr:nth-child(even) td[data-hero-fail="1"],
    ${D} .transcript-view.hero-tr-compact .container-table table tbody tr:hover td[data-hero-fail="1"] {
        background-color: rgba(224, 90, 64, 0.18) !important;
        color: #ff7b72 !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table tbody td[data-hero-col="efx"][data-hero-fx-nonzero="1"] {
        color: #ff7b72 !important;
    }

    ${D} .transcript-view.hero-tr-compact .container-table table .empty {
        color: var(--hero-dm-text-muted) !important;
    }

    /* Элементы нашего userscript: страница синхронизации */
    ${D} #hero-sync-compact-toggle {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} #hero-sync-compact-toggle:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-sync-compact-toggle.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} #hero-sync-compact-toggle.is-active:hover {
        background: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr[data-hero-sync-col="left"] {
        border-left-color: var(--hero-dm-border) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr[data-hero-sync-col="right"] {
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr[data-hero-sync-first="1"] {
        border-top-color: var(--hero-dm-border) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr[data-hero-sync-last="1"] {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr > th {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr > td {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    @media (max-width: 1100px) {
        ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card > table.detail-view > tbody > tr[data-hero-sync-col="right"] {
            border-left-color: var(--hero-dm-border) !important;
        }
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-status-badge.is-ok,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-student-badge.is-active {
        background: rgba(46, 160, 67, 0.2) !important;
        border-color: rgba(63, 185, 80, 0.45) !important;
        color: #7ee787 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-status-badge.is-warn {
        background: rgba(245, 158, 11, 0.2) !important;
        border-color: rgba(251, 191, 36, 0.45) !important;
        color: #ffd166 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-status-badge.is-error {
        background: rgba(224, 90, 64, 0.2) !important;
        border-color: rgba(248, 113, 113, 0.45) !important;
        color: #ff8a80 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-status-badge.is-pending {
        background: rgba(45, 103, 196, 0.24) !important;
        border-color: rgba(110, 168, 254, 0.45) !important;
        color: #9ec5fe !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-status-badge.is-muted,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-main-card .hero-sync-student-badge.is-muted {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-summary-bar {
        background: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-action-btn,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-copy-btn {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip:hover,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-action-btn:hover,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-copy-btn:hover {
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-action-btn.is-copied,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-copy-btn.is-copied {
        background: rgba(46, 160, 67, 0.22) !important;
        border-color: rgba(63, 185, 80, 0.5) !important;
        color: #7ee787 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip .hero-sync-chip-count {
        background: #2c3545 !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="critical"] .hero-sync-chip-count {
        background: rgba(224, 90, 64, 0.24) !important;
        color: #ff8a80 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="error"] .hero-sync-chip-count {
        background: rgba(245, 158, 11, 0.22) !important;
        color: #ffd166 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="ok"] .hero-sync-chip-count {
        background: rgba(46, 160, 67, 0.22) !important;
        color: #7ee787 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="skipped"] .hero-sync-chip-count {
        background: #2c3545 !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="critical"].is-active {
        background: #b42318 !important;
        border-color: #d92d20 !important;
        color: #ffffff !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="error"].is-active {
        background: #b45309 !important;
        border-color: #d97706 !important;
        color: #ffffff !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="ok"].is-active {
        background: #1a7f46 !important;
        border-color: #2da44e !important;
        color: #ffffff !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip[data-filter="skipped"].is-active {
        background: #475569 !important;
        border-color: #64748b !important;
        color: #ffffff !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-filter-chip.is-active .hero-sync-chip-count {
        background: rgba(255, 255, 255, 0.22) !important;
        color: #ffffff !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-zone-title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-zone-count {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-zone-count.is-warn {
        background: rgba(245, 158, 11, 0.2) !important;
        border-color: rgba(251, 191, 36, 0.45) !important;
        color: #ffd166 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-zone-count.is-critical {
        background: rgba(224, 90, 64, 0.2) !important;
        border-color: rgba(248, 113, 113, 0.45) !important;
        color: #ff8a80 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-all-ok-banner {
        background: rgba(46, 160, 67, 0.16) !important;
        border-color: rgba(63, 185, 80, 0.4) !important;
        color: #7ee787 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-card {
        background: var(--hero-dm-surface) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-card.is-error {
        border-color: rgba(245, 158, 11, 0.35) !important;
        border-left-color: #f59e0b !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-card.is-critical {
        border-color: rgba(248, 113, 113, 0.38) !important;
        border-left-color: #f87171 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-head {
        background: rgba(245, 158, 11, 0.1) !important;
        border-bottom-color: rgba(245, 158, 11, 0.22) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-card.is-critical .hero-sync-issue-head {
        background: rgba(224, 90, 64, 0.12) !important;
        border-bottom-color: rgba(248, 113, 113, 0.24) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-toggle {
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-chevron {
        border-right-color: var(--hero-dm-text-muted) !important;
        border-bottom-color: var(--hero-dm-text-muted) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-badge.is-error {
        background: rgba(245, 158, 11, 0.2) !important;
        border-color: rgba(251, 191, 36, 0.45) !important;
        color: #ffd166 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-badge.is-critical {
        background: rgba(224, 90, 64, 0.22) !important;
        border-color: rgba(248, 113, 113, 0.45) !important;
        color: #ff8a80 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-err-group.is-error .hero-sync-err-group-label {
        color: #ffd166 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-err-group.is-critical .hero-sync-err-group-label {
        color: #ff8a80 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-err-item {
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-err-group.is-error .hero-sync-err-item {
        background: rgba(245, 158, 11, 0.08) !important;
        border-left-color: #f59e0b !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-err-group.is-critical .hero-sync-err-item {
        background: rgba(224, 90, 64, 0.1) !important;
        border-left-color: #f87171 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-extra-kv th,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-extra-kv td {
        border-top-color: var(--hero-dm-border-subtle) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-extra-kv th {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-issue-footer {
        background: var(--hero-dm-surface-alt) !important;
        border-top-color: var(--hero-dm-border-subtle) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-ok-card {
        background: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        border-left-color: #3fb950 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-ok-head:hover,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-ok-card.hero-sync-card-expanded .hero-sync-ok-head {
        background: rgba(46, 160, 67, 0.1) !important;
        border-bottom-color: rgba(63, 185, 80, 0.25) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-ok-title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-ok-badge {
        background: rgba(46, 160, 67, 0.2) !important;
        border-color: rgba(63, 185, 80, 0.45) !important;
        color: #7ee787 !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-ok-meta {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-detail-mini tr + tr td,
    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-detail-mini tr + tr th {
        border-top-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-detail-mini th {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-detail-mini td {
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-skipped-card {
        background: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-view-root.hero-sync-compact .hero-sync-skipped-badge {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    /* Элементы нашего userscript: модалка создания справки */
    ${D} #hero-ref-modal-backdrop {
        background: rgba(7, 10, 15, 0.72) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-modal {
        background: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-modal-header {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-modal-title {
        color: var(--hero-dm-text) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-all-link {
        color: var(--hero-dm-link) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-all-link:hover {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-modal-close {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-modal-close:hover {
        background: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-status-box {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-status-box.is-error {
        background: rgba(224, 90, 64, 0.14) !important;
        border-color: rgba(224, 90, 64, 0.45) !important;
        color: #ff7b72 !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-retry-btn {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-link) !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-field label {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-student-box {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-student-id {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-select {
        background: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-select:focus {
        border-color: #4b83e0 !important;
        box-shadow: 0 0 0 2px rgba(75, 131, 224, 0.28) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-select.is-invalid {
        border-color: #e05a40 !important;
        box-shadow: 0 0 0 2px rgba(224, 90, 64, 0.22) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-error {
        color: #ff7b72 !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-btn-cancel {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-btn-cancel:hover {
        background: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-btn-submit {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} #hero-ref-modal-backdrop .hero-ref-btn-submit:hover:not(:disabled) {
        background: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
    }

    /* Элементы нашего userscript: кнопки навигации */
    ${D} .hero-nav-btn {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.4) !important;
    }

    ${D} .hero-nav-btn:hover {
        background: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
    }

    ${D} .hero-nav-tooltip {
        background: #0d1117 !important;
        color: #f0f6fc !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    /* Элементы нашего userscript: быстрые кнопки рейтингов */
    ${D} .hero-fast-btn {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-fast-btn.btn-up,
    ${D} .hero-fast-btn.btn-down {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-fast-btn:hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .hero-fast-btn.btn-1:hover,
    ${D} .hero-fast-btn.btn-up:hover {
        border-color: #6ea8fe !important;
        color: #9ec5fe !important;
    }

    ${D} .hero-fast-btn.btn-2:hover,
    ${D} .hero-fast-btn.btn-down:hover {
        border-color: #4cc38a !important;
        color: #7ee2b8 !important;
    }

    ${D} .hero-fast-btn.queued {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .hero-fast-btn.loading {
        background-color: #1d3557 !important;
        border-color: #4b83e0 !important;
        color: #cfe2ff !important;
    }

    ${D} .hero-fast-btn.success {
        background-color: #193829 !important;
        border-color: #2ea043 !important;
        color: #7ee787 !important;
    }

    ${D} .hero-fast-btn.error {
        background-color: #3d1f24 !important;
        border-color: #d14124 !important;
        color: #ff9492 !important;
    }

    ${D} .hero-fast-btn.batch-stop {
        background-color: #3b2f15 !important;
        border-color: #d29922 !important;
        color: #f2cc60 !important;
    }

    /* Элементы нашего userscript: статус отслеживания */
    ${D} .hero-sync-wrap {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hero-sync-badge {
        background: #1d304a !important;
        color: #9ec5fe !important;
    }

    ${D} .hero-sync-badge.done {
        background: #193829 !important;
        color: #7ee787 !important;
    }

    ${D} .hero-sync-badge.warn {
        background: #3b2f15 !important;
        color: #f2cc60 !important;
    }

    ${D} .hero-sync-btn {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .hero-sync-btn:hover {
        background: var(--hero-dm-surface-hover) !important;
    }

    /* Angular-микрофронтенд (ng_live/client-apps-next: «Контингент общий» и др.) */
    ${D} .general-contingent-block .i-content-name,
    ${D} .info-students-block__content .i-content-name {
        color: var(--hero-dm-text) !important;
    }

    ${D} .navigation-m-i,
    ${D} .navigation-m-i__name .n-i-m-name {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .navigation-m-i__name:hover,
    ${D} .navigation-m-i__name.active {
        background-color: var(--hero-dm-surface-alt) !important;
    }

    ${D} .navigation-m-i__name:hover .n-i-m-name,
    ${D} .navigation-m-i__name.active .n-i-m-name {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .navigation-m-i__name .n-i-m-icon svg path[fill="#1E1E1E"],
    ${D} .navigation-m-i__name .n-i-m-icon svg path[fill="#1e1e1e"],
    ${D} .navigation-m-i__name .n-i-m-icon svg path[fill="#000"],
    ${D} .navigation-m-i__name .n-i-m-icon svg path[fill="#000000"] {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} .navigation-m-i__name .n-i-m-icon svg path[stroke="#1E1E1E"],
    ${D} .navigation-m-i__name .n-i-m-icon svg path[stroke="#1e1e1e"],
    ${D} .navigation-m-i__name .n-i-m-icon svg path[stroke="#000"],
    ${D} .navigation-m-i__name .n-i-m-icon svg path[stroke="black"] {
        stroke: var(--hero-dm-text-secondary) !important;
    }

    ${D} .navigation-menu-line__more-btn,
    ${D} .navigation-menu-line__measure-more {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .navigation-menu-line__overflow,
    ${D} .navigation-m-i__drop-down-list,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item .d-d-item__children {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.48) !important;
    }

    ${D} .navigation-m-i__drop-down-list .drop-down-list__description,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item .d-d-item__children-item {
        color: var(--hero-dm-text) !important;
    }

    ${D} .navigation-m-i__drop-down-list .drop-down-list__description:hover,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item:hover,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item .d-d-item__children-item:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .navigation-m-i .block-d-d__icon,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__description:hover .block-d-d__icon,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item:hover .block-d-d__icon,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item .d-d-item__children-item:hover .block-d-d__icon,
    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item--inactive:hover .block-d-d__icon {
        background-color: var(--hero-dm-surface-alt) !important;
    }

    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item .d-d-item__children-icon {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .navigation-m-i__drop-down-list .drop-down-list__block .d-d-content__item--inactive .d-d-item__name {
        color: #5e6a7d !important;
    }

    /* Карточки статистики контингента */
    ${D} .info-students-block__content .i-block-show .i-content-item {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 3px 10px rgba(0, 0, 0, 0.25) !important;
    }

    ${D} .info-students-block__content .i-block-show .i-content-item .i-content-item-info__name {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .info-students-block__content .i-block-show .i-content-item .i-content-item-info__count {
        color: var(--hero-dm-text) !important;
    }

    ${D} .general-contingent-block .info-block-g__loader .loader-block,
    ${D} .grid-block__content .loader-filters {
        background-color: var(--hero-dm-surface-alt) !important;
    }

    /* Angular Data Grid (.grid-table-n / .new-grid) */
    ${D} .grid-table-n {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .option-block__options-btn .__options-btn-export,
    ${D} .option-block__options-btn .btn-all-info-filter,
    ${D} .option-block__filter-select .__filter-select-btn {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .option-block__options-btn .__options-btn-export:hover,
    ${D} .option-block__options-btn .btn-all-info-filter:hover,
    ${D} .option-block__filter-select .__filter-select-btn:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #4b83e0 !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .option-block__options-btn .btn-all-info-filter .number-of-filters-used {
        background-color: #3d2124 !important;
        color: #ff8a80 !important;
    }

    ${D} .option-block__options-btn .btn-all-info-filter svg.icon-filter path {
        stroke: var(--hero-dm-text-secondary) !important;
    }

    ${D} .option-block__options-btn .__options-btn-column svg rect[stroke="#D4D4D4"] {
        stroke: var(--hero-dm-border) !important;
    }

    ${D} .option-block__options-btn .__options-btn-column svg path[stroke="#262626"] {
        stroke: var(--hero-dm-text-secondary) !important;
    }

    ${D} .new-header-grid,
    ${D} .new-grid .new-grid-table,
    ${D} .filter-block-h {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .new-grid-item .item-name-table .item-name-table-name-h__name {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .new-grid-item .item-name-table .item-name-table-name-h:hover .item-name-table-name-h__name,
    ${D} .new-grid-item .item-text-table__hover:hover {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .new-grid-item .filter-v-t {
        background-color: rgba(110, 168, 254, 0.18) !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} .new-grid-item.filter-visual {
        color: var(--hero-dm-link) !important;
    }

    ${D} .new-grid-item .handle {
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .item-name-table-name-h__filter svg path,
    ${D} .item-name-table__filter-sort svg path {
        stroke: var(--hero-dm-text-muted) !important;
    }

    ${D} .new-grid .new-grid-attach {
        background-color: var(--hero-dm-surface) !important;
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .new-grid .new-grid-normal {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .new-grid__table-t:hover,
    ${D} .new-grid__table-t:hover .new-grid-attach,
    ${D} .new-grid__table-t:hover .new-grid-normal {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .content-table__list {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .content-table__list .table-item,
    ${D} .content-table__list .text-item,
    ${D} .content-table__list .text-item__value,
    ${D} .content-table__list .group-item {
        color: var(--hero-dm-text) !important;
    }

    ${D} .content-table__list .no-data-text {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .checkbox-item-h svg rect[fill="white"],
    ${D} svg.checkbox-item rect[fill="white"] {
        fill: var(--hero-dm-input-bg) !important;
    }

    ${D} .checkbox-item-h svg rect[stroke="#D4D4D4"],
    ${D} svg.checkbox-item rect[stroke="#D4D4D4"] {
        stroke: #465772 !important;
    }

    ${D} .content-table__list .table-item .action-menu-trigger,
    ${D} app-navigation-menu-line.action-menu-navigation-menu .navigation-m-i {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .content-table__list .table-item .action-menu-trigger:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} .content-table__list .table-item .action-menu-popup {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.48) !important;
    }

    ${D} .grid-table-n__table .grid-table-content .action-btn-block,
    ${D} .fixed-item,
    ${D} .grid-table-n__table .grid-table-content .grid-table-show .grid-table-show__table .no-info-wrapper .no-info,
    ${D} .tooltip-information-text {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} .grid-table-n__table .grid-table-content .action-btn-block .btn-block__info .text-select,
    ${D} .grid-table-n__table .grid-table-content .grid-table-show .grid-table-show__table .no-info-wrapper__text {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .grid-table-n__table .grid-table-content .action-btn-block .btn-block__info .btn-icon-close {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} .grid-table-n__table .grid-table-content .grid-table-show::-webkit-scrollbar-track {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .grid-table-n__table .grid-table-content .grid-table-show::-webkit-scrollbar-thumb {
        background-color: #39465c !important;
    }

    ${D} .grid-table-n__footer {
        background-color: var(--hero-dm-surface-alt) !important;
        border-top: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .grid-table-n__footer .pagination-block__set-pagination .text-pagination,
    ${D} .grid-table-n__footer .pagination-block__set-pagination .text-count {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .drop-down-item {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .drop-down-item__text,
    ${D} .drop-down-item mat-icon {
        color: var(--hero-dm-text) !important;
    }

    /* Angular Material overlays */
    ${D} .mat-mdc-menu-panel,
    ${D} .mat-mdc-select-panel,
    ${D} .mat-mdc-dialog-surface,
    ${D} .mat-mdc-autocomplete-panel {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .mat-mdc-menu-item,
    ${D} .mat-mdc-option {
        color: var(--hero-dm-text) !important;
    }

    ${D} .mat-mdc-menu-item:hover,
    ${D} .mat-mdc-option:hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    /* Выдвижное меню «Управление колонками» в Angular-гриде */
    ${D} .select-columns-block {
        background-color: var(--hero-dm-surface) !important;
        border-left: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: -8px 0 28px rgba(0, 0, 0, 0.48) !important;
    }

    ${D} .select-columns-block .icon-close-b {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .select-columns-block .icon-close-b:hover {
        color: #ffffff !important;
    }

    ${D} .select-columns-block__content .header-text-b {
        color: var(--hero-dm-text) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .select-columns-block__content .columns-attached {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .select-columns-block__content .all-columns-b {
        scrollbar-color: #39465c #1b212b;
    }

    ${D} .select-columns-block__content .all-columns-b::-webkit-scrollbar-track {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .select-columns-block__content .all-columns-b::-webkit-scrollbar-thumb {
        background-color: #39465c !important;
    }

    ${D} .list-checkbox-b .disabled-item {
        background-color: var(--hero-dm-surface-alt) !important;
    }

    ${D} .list-checkbox-b__item:hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .list-checkbox-b__item .checkbox-text span,
    ${D} .cdk-drag-preview .select-item .checkbox-text span {
        color: var(--hero-dm-text) !important;
    }

    ${D} .list-checkbox-b__item:hover .checkbox-text span {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .list-checkbox-b__item .select-item .drag-handle__icon,
    ${D} .list-checkbox-b__item .icon-info-s-c,
    ${D} .cdk-drag-preview .attached-block__icon {
        color: var(--hero-dm-link) !important;
    }

    ${D} .select-columns-block .attached-block svg rect[fill="white"],
    ${D} .select-columns-block .icon-info-s-c rect[fill="white"] {
        fill: var(--hero-dm-input-bg) !important;
    }

    ${D} .select-columns-block .attached-block svg rect[stroke="#D4D4D4"],
    ${D} .select-columns-block .icon-info-s-c rect[stroke="#D4D4D4"] {
        stroke: var(--hero-dm-border) !important;
    }

    ${D} .cdk-drag-preview {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .select-columns-block .reset-table {
        background-color: var(--hero-dm-surface) !important;
        border-top-color: var(--hero-dm-border) !important;
    }

    ${D} .select-columns-block .reset-table .reset-table-btn {
        background-color: rgba(110, 168, 254, 0.16) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .select-columns-block .reset-table .reset-table-btn:hover {
        background-color: rgba(110, 168, 254, 0.26) !important;
    }

    ${D} .select-columns-block .reset-table .reset-table-btn__text,
    ${D} .select-columns-block .reset-table .reset-table-btn__icon {
        color: var(--hero-dm-link-hover) !important;
    }

    /* Боковая панель фильтров и ng-select в Angular-гриде */
    ${D} .filter-columns-block {
        background-color: var(--hero-dm-bg) !important;
        border-left: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .filter-columns-block .icon-close-b {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .filter-columns-block__content .header-text-b,
    ${D} .filter-columns-block__content .list-filter-content .list-filter-item,
    ${D} .filter-columns-block__content .list-filter-btn {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .filter-columns-block__content .list-filter-content::-webkit-scrollbar-track {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .filter-columns-block__content .list-filter-content::-webkit-scrollbar-thumb {
        background-color: #39465c !important;
    }

    ${D} .filter-columns-block__content .list-filter-btn .ext-g {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .filter-columns-block__content .list-filter-btn .ext-g:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} .filter-columns-block input.form-input {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        -webkit-text-fill-color: var(--hero-dm-text) !important;
    }

    ${D} .ng-select .ng-select-container {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .ng-select .ng-select-container .ng-value-container .ng-placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .ng-select .ng-select-container .ng-value-container .ng-value,
    ${D} .ng-select .ng-select-container .ng-value-container .ng-value .ng-value-label,
    ${D} .ng-select .ng-select-container .ng-value-container .ng-input > input {
        color: var(--hero-dm-text) !important;
    }

    ${D} .ng-select .ng-select-container .ng-value-container .ng-input > input {
        background-color: transparent !important;
        border: none !important;
        box-shadow: none !important;
    }

    ${D} .ng-select .ng-clear-wrapper {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .ng-select .ng-clear-wrapper:hover {
        color: #ff8a80 !important;
    }

    ${D} .ng-select .ng-arrow-wrapper .ng-arrow {
        border-color: var(--hero-dm-text-muted) transparent transparent !important;
    }

    ${D} .ng-dropdown-panel {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        box-shadow: 0 10px 26px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        scrollbar-color: #3a4659 #151921;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-header,
    ${D} .ng-dropdown-panel .ng-dropdown-footer {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-optgroup,
    ${D} .group-control .ng-select .ng-dropdown-panel .ng-dropdown-panel-items .ng-optgroup {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-muted) !important;
        border-bottom: 1px solid var(--hero-dm-border-subtle) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-optgroup.ng-option-marked {
        background-color: var(--hero-dm-surface-hover) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-option {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-option.ng-option-disabled {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-option.ng-option-selected {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-option.ng-option-marked {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    /* Angular-журнал оценок (/ru/gradebook/general/, app-general-summary) */
    ${D} .general-actions {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .general-actions mat-icon {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .general-actions div {
        background-color: rgba(110, 168, 254, 0.16) !important;
    }

    ${D} .gradebook-active-filter button {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .gradebook-active-filter:hover button,
    ${D} .gradebook-active-filter:focus button {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .gradebook-active-filter .item {
        background-color: rgba(110, 168, 254, 0.14) !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} .gradebook-container__title,
    ${D} .gradebook-container__filter-group,
    ${D} .gradebook-container__view.not-found,
    ${D} .not-found-data__loader,
    ${D} .gradebook-loader,
    ${D} .result-view-container--footer {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .gradebook-container__title button:not(.submit),
    ${D} .module__btn,
    ${D} .module__name .load-actions {
        color: var(--hero-dm-link) !important;
    }

    ${D} .group-control .label,
    ${D} .gradebook-container .label,
    ${D} .pagination-container {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .group-control .ng-select .ng-select-container .ng-value-container .ng-value p {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} label.search-input {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} label.search-input .search-input__field {
        background-color: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} label.search-input .search-input__field::placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} label.search-input .search-input__icon {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} label.search-input.search-input--disabled {
        background-color: #191f29 !important;
    }

    ${D} .pagination-select-options .ng-select-container {
        background-color: rgba(110, 168, 254, 0.16) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .pagination-select-options .ng-dropdown-panel-items,
    ${D} .pagination-select-options .ng-dropdown-panel-items .ng-option {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .pagination-container button,
    ${D} .pagination-container button mat-icon {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .pagination-container button:disabled,
    ${D} .pagination-container button:disabled mat-icon {
        color: #5e6a7d !important;
    }

    ${D} .module__name,
    ${D} .stream__name,
    ${D} .stream.disabled .stream__name:hover {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .stream__name.active,
    ${D} .stream__name:hover {
        background-color: rgba(45, 103, 196, 0.22) !important;
    }

    ${D} .stream__title,
    ${D} .stream__learners {
        color: var(--hero-dm-text) !important;
    }

    ${D} .stream__empl {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .stream__lesson,
    ${D} .stream__id {
        background-color: rgba(110, 168, 254, 0.18) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .gradebook-container .mat-drawer-content,
    ${D} app-general-summary mat-drawer-content,
    ${D} .gradebook-container .learners {
        background-color: var(--hero-dm-bg) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .unique-lessons-date__item {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .unique-lessons-date__item span:first-child {
        color: var(--hero-dm-text) !important;
    }

    ${D} .unique-lessons-date__item span:nth-child(2) {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .unique-lessons-date__item.active {
        background-color: rgba(45, 103, 196, 0.22) !important;
        border-color: var(--hero-dm-link) !important;
    }

    ${D} .unique-lessons-date__item.active span {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .horizontal-scroll .scroll-btn {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .horizontal-scroll .scroll-btn:hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .learners__header.white,
    ${D} .learners__body.white,
    ${D} .gradebook-container .white {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .learner__load-name,
    ${D} .sort-block__name,
    ${D} .rk-head__name,
    ${D} .custom-register {
        color: var(--hero-dm-text) !important;
    }

    ${D} .learner-list-container,
    ${D} .lesson-list-container {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .learner-list-container .table-head,
    ${D} .lesson-list-container .table-head,
    ${D} .result-view-container--header {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .lesson-list-container .table-head.isToday,
    ${D} .table-head.isToday {
        background-color: #2b1f24 !important;
    }

    ${D} .table-head span.lesson_date,
    ${D} .lesson_date {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .lesson-list-container .table-head.head-btn .table-row button {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .learner-list-container .table-row,
    ${D} .lesson-list-container .table-row,
    ${D} .lesson-list-container .table-row.no_id,
    ${D} .lesson-list-container .table-row.no_gradebook,
    ${D} .lesson-list-container:last-child .table-row {
        background-color: var(--hero-dm-surface) !important;
        border-bottom-color: var(--hero-dm-border-subtle) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .learner-list-container .table-row:nth-child(2n+1),
    ${D} .lesson-list-container .table-row:nth-child(2n+1) {
        background-color: #1f2632 !important;
    }

    ${D} .learner-list-container .table-row .row-name,
    ${D} .status-short-name {
        color: var(--hero-dm-text) !important;
    }

    ${D} .learner-list-container .table-row .row-id span,
    ${D} .lesson-list-container .table-row a,
    ${D} .learner-columns .table-row .idss,
    ${D} .auto-calculate,
    ${D} .lesson-list-container .table-row .total-admit {
        color: var(--hero-dm-link) !important;
    }

    ${D} .learner-columns .table-row .idss {
        background-color: rgba(110, 168, 254, 0.16) !important;
    }

    ${D} .lesson-list-container.control .table-row {
        background-color: rgba(45, 103, 196, 0.16) !important;
    }

    ${D} .lesson-list-container.control .table-row:nth-child(2n+1) {
        background-color: rgba(45, 103, 196, 0.24) !important;
    }

    ${D} .lesson-list-container.rating .table-row,
    ${D} .lesson-list-container.average_score .table-row {
        background-color: rgba(255, 102, 102, 0.14) !important;
    }

    ${D} .lesson-list-container.rating .table-row:nth-child(2n+1),
    ${D} .lesson-list-container.average_score .table-row:nth-child(2n+1) {
        background-color: rgba(255, 102, 102, 0.22) !important;
    }

    ${D} .lesson-list-container.average .table-row {
        background-color: rgba(255, 181, 0, 0.14) !important;
    }

    ${D} .lesson-list-container.average .table-row:nth-child(2n+1) {
        background-color: rgba(255, 181, 0, 0.22) !important;
    }

    ${D} .lesson-list-container.exam .table-row {
        background-color: rgba(216, 0, 39, 0.16) !important;
    }

    ${D} .lesson-list-container.isActive .table-row {
        background-color: rgba(45, 103, 196, 0.18) !important;
    }

    ${D} .lesson-list-container.isActive .table-row:nth-child(2n+1) {
        background-color: rgba(45, 103, 196, 0.26) !important;
    }

    ${D} .lesson-list-container.isToday .table-row {
        background-color: rgba(209, 65, 36, 0.1) !important;
    }

    ${D} .lesson-list-container.noPassedEmployee .table-row,
    ${D} .lesson-list-container .table-row.isAccess {
        background-color: #242a35 !important;
    }

    ${D} .lesson-list-container .table-row.is-remediation {
        background-color: #1e3124 !important;
    }

    ${D} .lesson-list-container .table-row.is-remediation-expired {
        background-color: #362b17 !important;
    }

    ${D} .gradebook-withdrawal-cell {
        background-color: #3a2024 !important;
        color: #ff8a80 !important;
    }

    ${D} .lesson-list-container .table-row.row-hovered,
    ${D} .learner-list-container .table-row.row-hovered,
    ${D} .lesson-list-container .table-row:hover {
        background-color: rgba(110, 168, 254, 0.2) !important;
    }

    ${D} .lesson-list-container .table-row.low,
    ${D} .lesson-list-container .table-row.not_admittance,
    ${D} .lesson-list-container .table-row .total-admit-percent,
    ${D} .absent {
        color: #ff7b72 !important;
    }

    ${D} .lesson-list-container .table-row.admittance,
    ${D} .lesson-list-container .table-row .admit-all-reason,
    ${D} .present {
        color: #7ee787 !important;
    }

    ${D} .lesson-list-container .table-row input,
    ${D} .learners .search-block input {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .lesson-list-container .table-row input[readonly] {
        background-color: #232a36 !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .skip-btn .mat-icon,
    ${D} .learners .search-block .mat-icon {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .columnVisibleBlock,
    ${D} .tooltip-container {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .columnVisibleBlock .item,
    ${D} .selected-column-container > div {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .columnVisibleBlock .comment {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .columnVisibleBlock .comment textarea {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .remediation-card {
        background-color: #1f3022 !important;
        border-color: #37603c !important;
        color: #d6f5d6 !important;
    }

    ${D} .remediation-card__title {
        color: #9be9a8 !important;
    }

    ${D} .lesson-status-list span.green {
        background-color: #1f3320 !important;
        color: #7ee787 !important;
    }

    ${D} .lesson-status-list span.orange,
    ${D} .lesson-status-list span.yellow {
        background-color: #3b2f15 !important;
        color: #f2cc60 !important;
    }

    ${D} .lesson-status-list span.red {
        background-color: #3d1f24 !important;
        color: #ff8a80 !important;
    }

    ${D} .no-schedule-message {
        background-color: #332914 !important;
        border-color: #b08620 !important;
        color: #f2cc60 !important;
    }

    ${D} .gradebook-container .message {
        background-color: rgba(45, 103, 196, 0.16) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .gradebook-container .lesson-list-container.average_score .table-row.no_id,
    ${D} .gradebook-container .lesson-list-container.rating .table-row.no_id {
        background-color: rgba(255, 102, 102, 0.14) !important;
    }

    ${D} .gradebook-container .lesson-list-container.average_score .table-row.no_id:nth-child(2n+1),
    ${D} .gradebook-container .lesson-list-container.rating .table-row.no_id:nth-child(2n+1) {
        background-color: rgba(255, 102, 102, 0.22) !important;
    }

    ${D} .gradebook-container .lesson-list-container .table-row.no_id,
    ${D} .gradebook-container .lesson-list-container .table-row.no_gradebook {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .gradebook-container button.save-btn:hover:not([disabled]),
    ${D} .gradebook-container .submit:hover {
        background-color: var(--hero-dm-accent-hover) !important;
        color: #ffffff !important;
    }

    ${D} .gradebook-container,
    ${D} .gradebook-container * {
        scrollbar-color: #39465c #1b212b;
    }

    ${D} .gradebook-container::-webkit-scrollbar-track,
    ${D} .gradebook-container *::-webkit-scrollbar-track {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .gradebook-container::-webkit-scrollbar-thumb,
    ${D} .gradebook-container *::-webkit-scrollbar-thumb {
        background-color: #39465c !important;
    }

    /* Страница семестра и академический календарь (/ru/semester/view) */
    ${D} .academic-calendar-filter,
    ${D} .academic-calendar-filter.position-block-filter {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar-name {
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .academic-calendar-name .academic-calendar-name__name {
        background-color: rgba(110, 168, 254, 0.14) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .academic-calendar__values {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list,
    ${D} .academic-calendar__info-list .academic-calendar__list {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li.calendar_process_title,
    ${D} .calendar_process_title {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-bottom-color: var(--hero-dm-border) !important;
        border-left-color: var(--hero-dm-border) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li.calendar_process_title .item,
    ${D} .calendar_process_title .item {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
        border-left-color: var(--hero-dm-border) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li:not(.calendar_process_title) {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li:not(.calendar_process_title):hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li .item,
    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li .item .name-period {
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list li .date-format {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .academic-calendar__info-list a.values-item__btn-edit,
    ${D} .academic-calendar__info-list .values-item__btn-edit {
        background-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .academic-calendar__info-list a.values-item__btn-edit:hover,
    ${D} .academic-calendar__info-list .values-item__btn-edit:hover {
        background-color: var(--hero-dm-accent-hover) !important;
        color: #ffffff !important;
    }

    ${D} .academic-calendar__info-list a.values-item__btn-edit.delete,
    ${D} .academic-calendar__info-list .values-item__btn-edit.delete {
        background-color: #b82c3a !important;
        color: #ffffff !important;
    }

    ${D} .academic-calendar__info-list a.values-item__btn-edit.delete:hover,
    ${D} .academic-calendar__info-list .values-item__btn-edit.delete:hover {
        background-color: #d13847 !important;
        color: #ffffff !important;
    }

    ${D} .academic-calendar__info-list .btn-secondary {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar__info-list .btn-secondary:hover {
        background-color: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
        box-shadow: 0 0 10px rgba(0, 0, 0, 0.45) !important;
    }

    ${D} .academic-calendar__info-list .dropdown-menu {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .semester_calendar_process_tooltip .info-icon-tooltip {
        color: var(--hero-dm-link) !important;
    }

    ${D} .semester_calendar_process_tooltip .info-icon-tooltip:hover {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .semester_calendar_process_tooltip .tooltip-content {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list .semester_calendar_process_tooltip .tooltip-content li,
    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list .semester_calendar_process_tooltip .tooltip-content li:hover,
    ${D} .semester_calendar_process_tooltip .tooltip-content li {
        background: transparent !important;
        border: none !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar .academic-calendar__header .left .left__name-department,
    ${D} .semester-view .homework-dropdown__list {
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar .academic-calendar__header .left .left__education-levels .levels {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .academic-calendar .academic-calendar__header .left .left__forms-of-education {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .academic-calendar .academic-calendar__header .left .detail-list-education {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__info .info-item span {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .semester-view .box-count .box-count__number {
        color: var(--hero-dm-link) !important;
    }

    /* Страница отчётов и аккордеоны (/ru/report/*) */
    ${D} .accordion--text {
        color: var(--hero-dm-text) !important;
    }

    ${D} .accordion--set > a {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25) !important;
    }

    ${D} .accordion--set > a:hover,
    ${D} .accordion--set > a.active {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #3a4860 !important;
    }

    ${D} .accordion--set > a > i {
        color: var(--hero-dm-link) !important;
    }

    ${D} .accordion--content {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .accordion--content > .accordion--item {
        background-color: #1f2632 !important;
        border-color: var(--hero-dm-border-subtle) !important;
        box-shadow: none !important;
    }

    ${D} .accordion--content > .accordion--item + .accordion--item {
        border-top-color: var(--hero-dm-border) !important;
    }

    ${D} .accordion--content > .accordion--item:hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .accordion--content > .accordion--item a.accordion--text {
        color: var(--hero-dm-text) !important;
    }

    ${D} .accordion--content > .accordion--item a.accordion--text:hover {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .accordion--btns .btn {
        background-color: rgba(110, 168, 254, 0.12) !important;
        border-color: rgba(110, 168, 254, 0.3) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .accordion--btns .btn:hover {
        background-color: rgba(110, 168, 254, 0.22) !important;
        border-color: var(--hero-dm-link) !important;
        color: #ffffff !important;
    }

    ${D} .accordion--btns .btn .icon-wrapper {
        background-color: rgba(110, 168, 254, 0.18) !important;
    }

    ${D} #svgIcons symbol path[fill="#2D67C4"],
    ${D} #svgIcons symbol path[fill="#2d67c4"] {
        fill: var(--hero-dm-link) !important;
    }

    ${D} .general-accordion__name-text span,
    ${D} .general-report-info__item-text,
    ${D} .download-report-modal--main h2 {
        color: var(--hero-dm-text) !important;
    }

    ${D} .download-report-modal label,
    ${D} .download-report-modal--main .download-report-modal--close {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .general-accordion::after,
    ${D} .general-report-info__item::after {
        border-bottom-color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .general-accordion.collapsed::after,
    ${D} .general-report-info__item.collapsed::after {
        border-top-color: var(--hero-dm-text-secondary) !important;
    }

    /* Страница «Настройки семестра» (/ru/semester/grade-settings/*, app-semesters) */
    ${D} .semester-settings__menu {
        box-shadow: none !important;
    }

    @media screen and (max-width: 1370px) {
        ${D} .menu-semester-settings {
            background-color: var(--hero-dm-bg) !important;
            border: 1px solid var(--hero-dm-border) !important;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5) !important;
        }
    }

    ${D} .menu-semester-settings__item {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        border-left: 3px solid transparent !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .menu-semester-settings__item .name-item {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .menu-semester-settings__item:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #3a4860 !important;
    }

    ${D} .menu-semester-settings__item:hover .name-item {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .menu-semester-settings .active-item {
        background-color: var(--hero-dm-surface-alt) !important;
        border-left: 5px solid var(--hero-dm-link) !important;
    }

    ${D} .menu-semester-settings .active-item .name-item {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .main-block-semester {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .main-block-semester__header {
        border-bottom-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .main-block-semester__header span,
    ${D} .count-valid-absences-block__title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .semester-settings .main-container > .radio-btn-block {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        border-top-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .form-semester .filling-form .radio-btn-block,
    ${D} app-radio-btn .radio-btn-block {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .radio-btn-block__content .radio-item-block__label {
        color: var(--hero-dm-text) !important;
    }

    ${D} .radio-btn-block .checkmark,
    ${D} .radio-btn-block .no-checkmark {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: #465772 !important;
    }

    ${D} .radio-btn-block .line-position .radio-item-block:hover .checkmark,
    ${D} .radio-btn-block .line-position .radio-item-block:hover .no-checkmark {
        border-color: var(--hero-dm-link) !important;
    }

    ${D} .radio-btn-block .checkmark .checkmark-i,
    ${D} .radio-btn-block .no-checkmark .checkmark-i {
        background-color: var(--hero-dm-link) !important;
    }

    ${D} .radio-btn-block__save {
        background-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .radio-btn-block__save:hover {
        background-color: var(--hero-dm-accent-hover) !important;
        color: #ffffff !important;
    }

    ${D} .form-semester .filling-form .control-item .input-component .label-control .form-input,
    ${D} .input-component .label-control .form-input,
    ${D} .input-component .label-control .form-textarea,
    ${D} .form-semester .positions-calendar .calendar-input-custom {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        -webkit-text-fill-color: var(--hero-dm-text) !important;
    }

    ${D} .input-component .label-control .form-input:hover,
    ${D} .input-component .label-control .form-textarea:hover,
    ${D} .select-component .ng-select .ng-select-container:hover {
        border-color: #465772 !important;
        box-shadow: none !important;
    }

    ${D} .input-component .label-control .form-input::placeholder,
    ${D} .input-component .label-control .form-textarea::placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .disable-input-component .form-input,
    ${D} .disable-input-component .form-textarea,
    ${D} .select-component .readonly-status .ng-select-container,
    ${D} .select-component .ng-select.ng-select-disabled .ng-select-container {
        background-color: #191f29 !important;
        color: #6c788a !important;
        -webkit-text-fill-color: #6c788a !important;
    }

    ${D} .select-component .ng-select-container {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .select-component .ng-select span,
    ${D} .select-component .ng-select .ng-select-container .ng-value-container .ng-value,
    ${D} .select-component .ng-select .ng-select-container .ng-value-container .ng-input > input {
        color: var(--hero-dm-text) !important;
    }

    ${D} .select-component .ng-select .ng-select-container .ng-value-container .ng-placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .select-component .ng-dropdown-panel,
    ${D} .select-component .ng-dropdown-panel.ng-select-bottom,
    ${D} .form-semester .filling-form .ng-select .ng-select-bottom,
    ${D} .select-component .ng-dropdown-panel .ng-dropdown-panel-items {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.5) !important;
    }

    ${D} .select-component.multiple .ng-dropdown-panel .ng-dropdown-panel-items .ng-option {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .select-component.multiple .ng-dropdown-header,
    ${D} .select-component .select-container .list-visual-multi {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.48) !important;
    }

    ${D} .select-component .select-container .list-visual-multi__list .__list-item {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .select-component.multiple .select-item-v {
        background-color: rgba(110, 168, 254, 0.16) !important;
    }

    ${D} .select-component.multiple .select-item-v__item,
    ${D} .select-component.multiple .select-item-v__delete,
    ${D} .select-component .select-container .count-multiselect {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .select-component input[type="checkbox"] + label::before {
        background-color: var(--hero-dm-input-bg) !important;
        border: 1px solid #465772 !important;
        box-shadow: none !important;
    }

    ${D} .select-component .ng-header-tmp-s,
    ${D} .input-component .label-control .word-count-block__text,
    ${D} .list-with-icon__text {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .input-component .label-control .clear-btn:hover {
        background-color: rgba(255, 255, 255, 0.08) !important;
        color: #ffffff !important;
    }

    ${D} .label-control__text {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .description-text {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .label-control__text-short {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} app-text-hint .icon-ifo svg path[stroke="#0066FF"],
    ${D} app-text-hint .icon-ifo svg path[stroke="#0066ff"] {
        stroke: var(--hero-dm-link) !important;
    }

    ${D} .tooltip-info .mdc-tooltip__surface,
    ${D} .tooltip-information-info {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.48) !important;
    }

    ${D} .tooltip-error-text {
        background-color: #3d1f24 !important;
        color: #ff8a80 !important;
        border: 1px solid #9b4242 !important;
    }

    ${D} .count-valid-absences-block__warning {
        background-color: #332914 !important;
        border-color: #b08620 !important;
        color: #f2cc60 !important;
    }

    ${D} .count-valid-absences-block__warning p,
    ${D} .count-valid-absences-block__warning strong,
    ${D} .count-valid-absences-block__warning mat-icon {
        color: #f2cc60 !important;
    }

    ${D} .semester-settings .ngx-spinner-overlay {
        background-color: rgba(19, 23, 30, 0.78) !important;
    }

    /* Страницы расписания (app-learner-schedule, app-week, app-month, app-day, scheduling) */
    ${D} .calendar-page-wrapper {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .calendar-page-wrapper.scheduling {
        background-color: transparent !important;
        border: none !important;
    }

    ${D} .subject-component,
    ${D} .calendar-page-wrapper .scheduling-wrapper .scheduling-aside {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: -6px 0 24px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} .scheduling-aside,
    ${D} .selected-list .learner-scroll-container {
        scrollbar-color: #39465c #1b212b;
    }

    ${D} .scheduling-aside::-webkit-scrollbar-track,
    ${D} .selected-list .learner-scroll-container::-webkit-scrollbar-track {
        background-color: var(--hero-dm-surface) !important;
    }

    ${D} .scheduling-aside::-webkit-scrollbar-thumb,
    ${D} .selected-list .learner-scroll-container::-webkit-scrollbar-thumb {
        background-color: #39465c !important;
    }

    ${D} .scheduling-main .subject-component {
        background-color: transparent !important;
        border: none !important;
        box-shadow: none !important;
    }

    ${D} .subject-component h2,
    ${D} .schedule-component-header--top-line h2,
    ${D} .subject-component .subjectCountUsers span,
    ${D} .selected-count {
        color: var(--hero-dm-text) !important;
    }

    ${D} .subject-component h3 {
        color: var(--hero-dm-link) !important;
    }

    ${D} .schedule-component-header--bottom-line .mat-button-toggle-group {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} .schedule-component-header--bottom-line .mat-button-toggle-group .mat-button-toggle {
        background-color: transparent !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .schedule-component-header--bottom-line .mat-button-toggle-group .mat-button-toggle .mat-button-toggle-button,
    ${D} .schedule-component-header--bottom-line .mat-button-toggle-group .mat-button-toggle .mat-button-toggle-label-content {
        color: inherit !important;
    }

    ${D} .schedule-component-header--bottom-line .mat-button-toggle-group .mat-button-toggle:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
    }

    ${D} .schedule-component-header--bottom-line .mat-button-toggle-group .mat-button-toggle.mat-button-toggle-checked {
        background-color: rgba(45, 103, 196, 0.28) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .schedule-component-header--bottom-line .paginator-range-actions,
    ${D} .schedule-component-header--bottom-line .paginator-range-actions .btn-group {
        color: var(--hero-dm-text) !important;
    }

    ${D} .schedule-component-header--bottom-line .paginator-range-actions .btn-group button,
    ${D} .schedule-component-header--bottom-line button.filter {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} .schedule-component-header--bottom-line .paginator-range-actions .btn-group button:hover:not([disabled]),
    ${D} .schedule-component-header--bottom-line button.filter:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
    }

    ${D} .schedule-component-header--bottom-line .paginator-range-actions .btn-group button svg {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} .schedule-component-header--bottom-line .paginator-range-actions .btn-group button[disabled] {
        background-color: #191f29 !important;
        color: #5e6a7d !important;
        border-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .schedule-component-header--bottom-line .filter-wrapper {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.55) !important;
    }

    ${D} .schedule-component-header--bottom-line .filter-wrapper .title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .schedule-component-header--bottom-line .filter-wrapper > button {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-link-hover) !important;
        border-top: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .event-hours .item,
    ${D} .event-hours .item .lesson-divider span {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .event-hours .item .divider {
        background-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .event-hours .item .lesson-divider,
    ${D} .event-hours .item .lesson-divider::after {
        border-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .event-days .item {
        border-right-color: var(--hero-dm-border) !important;
    }

    ${D} .event-day-name-header {
        border-top-color: var(--hero-dm-border) !important;
        background-color: transparent !important;
    }

    ${D} .event-day-name-header .header-block,
    ${D} .event-day-name-header .header-block span {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .event-days .item.weekend .event-day-name-header .header-block,
    ${D} .event-days .item.weekend .event-day-name-header .header-block span {
        color: #f4836c !important;
    }

    ${D} .event-days .item.today .event-day-name-header {
        border-top-color: var(--hero-dm-link) !important;
        background-color: rgba(45, 103, 196, 0.16) !important;
        background-image: linear-gradient(to top, rgba(45, 103, 196, 0.04), rgba(110, 168, 254, 0.2)) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .event-days .item.today .event-day-name-header .header-block,
    ${D} .event-days .item.today .event-day-name-header .header-block span {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .event-day-list .event {
        background-color: var(--hero-dm-surface-alt) !important;
        border-left: 1px solid var(--hero-dm-border) !important;
        border-right: 1px solid var(--hero-dm-border) !important;
        border-bottom: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .event-day-list .event:hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .event-days .item.previous .event {
        opacity: 0.72 !important;
    }

    ${D} .event-day-list .event .event--time {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .event-day-list .event .event--title,
    ${D} .event-title {
        color: var(--hero-dm-text) !important;
    }

    ${D} .event-day-list .event .event--place,
    ${D} .event-day-list .event .event--place span,
    ${D} .event-list .event .event--place {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .month-component .overlay-horizontal,
    ${D} .month-component .overlay-horizontal .item,
    ${D} .month-component .overlay-vertical .item,
    ${D} .month-component--header,
    ${D} .month-component--grid,
    ${D} .dayOfTheWeek,
    ${D} .month-component .day-names,
    ${D} .month-grid .day-names {
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .month-component .day-names,
    ${D} .dayOfTheWeek,
    ${D} .month-component .week-date .date-text,
    ${D} .dayOfTheMonth--number {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .month-component .week-date.enabled,
    ${D} .week-date.enabled,
    ${D} .month-nav .date {
        color: var(--hero-dm-text) !important;
    }

    ${D} .month-component .week-date.enabled.today::after {
        background-color: rgba(45, 103, 196, 0.14) !important;
        background-image: linear-gradient(to top, rgba(45, 103, 196, 0.04), rgba(110, 168, 254, 0.18)) !important;
    }

    ${D} .month-component .week-date.enabled.today .date-text,
    ${D} .month-nav .date span {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .month-component .week-date.weekend,
    ${D} .month-component .week-date.enabled.weekend {
        background-color: rgba(255, 255, 255, 0.02) !important;
    }

    ${D} .dayOfTheMonth--event:not(.live):not(.more),
    ${D} .event_holidays {
        background-color: var(--hero-dm-surface-alt) !important;
        border-top: 1px solid var(--hero-dm-border-subtle) !important;
        border-right: 1px solid var(--hero-dm-border-subtle) !important;
        border-bottom: 1px solid var(--hero-dm-border-subtle) !important;
        box-shadow: none !important;
    }

    ${D} .dayOfTheMonth--event:not(.live):not(.more):hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .dayOfTheMonth--event:not(.live) .title,
    ${D} .holidays__name {
        color: var(--hero-dm-text) !important;
    }

    ${D} .dayOfTheMonth--event:not(.live) .time,
    ${D} .holidays__transfer {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .group-control .mat-mdc-form-field {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .group-control .mat-mdc-form-field .mat-mdc-input-element,
    ${D} .group-control .mat-form-field-appearance-fill .mat-mdc-form-field-flex .mat-mdc-form-field-infix input {
        background-color: transparent !important;
        border: none !important;
        box-shadow: none !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .group-control .mat-mdc-form-field input::placeholder {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .group-control.icon_dp .mat-mdc-form-field-icon-suffix {
        border-left-color: var(--hero-dm-border) !important;
    }

    ${D} .calendar-event-popup .mat-mdc-dialog-surface,
    ${D} .filter-event-popup .mat-mdc-dialog-surface,
    ${D} .general-event-popup .mat-mdc-dialog-surface,
    ${D} .event-conflict .mat-mdc-dialog-surface,
    ${D} .calendar-event-popup .popup,
    ${D} .calendar-event-popup .popup--header,
    ${D} .calendar-event-popup .popup--body {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .calendar-event-popup .popup--header a {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .calendar-event-popup .popup--header span,
    ${D} .calendar-event-popup .event-group,
    ${D} .calendar-event-popup .event-group span,
    ${D} .calendar-event-popup .event-group p,
    ${D} .calendar-event-popup .event-group div {
        color: var(--hero-dm-text) !important;
    }

    ${D} .subjectInfo {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .subjectInfo li {
        border-bottom-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .subjectInfo li > span {
        background-color: var(--hero-dm-surface-alt) !important;
        border-right-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .auditorium_place {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .scheduling-main .form-holder,
    ${D} .periods__group-btn,
    ${D} .periods .group_checkbox,
    ${D} .periods .lesson-expansion,
    ${D} .periods .lesson-expansion .form-holder,
    ${D} .filter_block_sidebar,
    ${D} .employee-group .employee-result > div {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .mat-expansion-panel,
    ${D}.${DARK_CLASS} .mat-expansion-panel-header,
    ${D}.${DARK_CLASS} .mat-expansion-panel-header.mat-expanded,
    ${D}.${DARK_CLASS} .lesson-expansion .mat-expansion-panel-header {
        background: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D}.${DARK_CLASS} .mat-expansion-panel-header:hover,
    ${D}.${DARK_CLASS} .mat-expansion-panel-header:focus,
    ${D}.${DARK_CLASS} .mat-expansion-panel-header.mat-expanded:hover,
    ${D}.${DARK_CLASS} .mat-expansion-panel-header.mat-expanded:focus,
    ${D}.${DARK_CLASS} .mat-expansion-panel:not(.mat-expanded) .mat-expansion-panel-header:not([aria-disabled="true"]):hover,
    ${D}.${DARK_CLASS} .mat-expansion-panel .mat-expansion-panel-header:not([aria-disabled="true"]).cdk-keyboard-focused,
    ${D}.${DARK_CLASS} .mat-expansion-panel .mat-expansion-panel-header:not([aria-disabled="true"]).cdk-program-focused,
    ${D}.${DARK_CLASS} .subject-expansion > .mat-expansion-panel-header:hover,
    ${D}.${DARK_CLASS} .subject-expansion > .mat-expansion-panel-header:focus,
    ${D}.${DARK_CLASS} .subject-expansion > .mat-expansion-panel-header.mat-expanded:hover,
    ${D}.${DARK_CLASS} .subject-expansion > .mat-expansion-panel-header.mat-expanded:focus,
    ${D}.${DARK_CLASS} .lesson-expansion .mat-expansion-panel-header:hover,
    ${D}.${DARK_CLASS} .lesson-expansion .mat-expansion-panel-header:focus {
        background: var(--hero-dm-surface-hover) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D}.${DARK_CLASS} .group-collapse > .mat-expansion-panel-header,
    ${D}.${DARK_CLASS} .group-collapse > .mat-expansion-panel-header.mat-expanded,
    ${D}.${DARK_CLASS} .group-collapse .mat-expansion-panel-header,
    ${D} .group-collapse .stream,
    ${D} .streams-parent .stream .mat-expansion-panel-header-title > div:first-child {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D}.${DARK_CLASS} .group-collapse > .mat-expansion-panel-header:hover,
    ${D}.${DARK_CLASS} .group-collapse > .mat-expansion-panel-header:focus,
    ${D}.${DARK_CLASS} .group-collapse > .mat-expansion-panel-header.mat-expanded:hover,
    ${D}.${DARK_CLASS} .group-collapse > .mat-expansion-panel-header.mat-expanded:focus,
    ${D}.${DARK_CLASS} .group-collapse .mat-expansion-panel-header:hover,
    ${D}.${DARK_CLASS} .group-collapse .mat-expansion-panel-header:focus {
        background: var(--hero-dm-surface-hover) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D}.${DARK_CLASS} .lesson-expansion.disabled-panel .mat-expansion-panel-header,
    ${D}.${DARK_CLASS} .lesson-expansion.disabled-panel .mat-expansion-panel-header:hover,
    ${D}.${DARK_CLASS} .lesson-expansion.disabled-panel .mat-expansion-panel-header:focus {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .mat-mdc-menu-item:hover {
        background-image: none !important;
        background-color: var(--hero-dm-surface-hover) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .mat-calendar,
    ${D} .mat-datepicker-content {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .mat-calendar-body-cell .mat-calendar-body-cell-content {
        color: var(--hero-dm-text) !important;
    }

    /* Настройка расписаний (/ru/timetable-exam/view/*, /ru/timetable/*) */
    ${D} .calendar-page-wrapper .scheduling-wrapper .scheduling-aside mat-accordion .streams-parent .stream .mat-expansion-panel-header-title > div:first-child:not(.active) {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .calendar-page-wrapper .scheduling-wrapper .scheduling-aside mat-accordion .streams-parent .stream .mat-expansion-panel-header-title > div:first-child:not(.active):hover {
        background: var(--hero-dm-surface-hover) !important;
    }

    ${D} .calendar-page-wrapper .scheduling-wrapper .scheduling-aside mat-accordion .streams-parent .stream .mat-expansion-panel-header-title > div:first-child.active {
        color: var(--hero-dm-text) !important;
    }

    ${D} .streams-parent .event {
        background-color: var(--hero-dm-surface) !important;
        border-bottom-color: var(--hero-dm-border-subtle) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .streams-parent .event span,
    ${D} .streams-parent .event.type_cycle p {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .filter_block_sidebar input {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .filter_block_sidebar .mat-button-toggle-appearance-standard .mat-button-toggle-label-content {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .filter_block_sidebar .mat-button-toggle-appearance-standard.mat-button-toggle-checked .mat-button-toggle-label-content {
        background-color: rgba(45, 103, 196, 0.28) !important;
        color: var(--hero-dm-link-hover) !important;
        border-color: var(--hero-dm-link) !important;
    }

    ${D} .mat-mdc-tab-group,
    ${D} .mat-mdc-tab-nav-bar,
    ${D} .mat-mdc-tab,
    ${D} .mat-mdc-tab-link {
        --mat-tab-active-label-text-color: #6ea8fe;
        --mat-tab-active-hover-label-text-color: #9ec5fe;
        --mat-tab-inactive-label-text-color: #8e99ab;
        --mat-tab-inactive-hover-label-text-color: #e4ebf5;
        --mat-tab-active-indicator-color: #6ea8fe;
    }

    ${D} .mat-mdc-tab.mdc-tab--active .mdc-tab__text-label {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .mat-mdc-tab:not(.mdc-tab--active) .mdc-tab__text-label {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .stream-info .item,
    ${D} .exam-settings .item {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .stream-info .item span {
        color: var(--hero-dm-text) !important;
    }

    ${D} .datepicker_custom_input .mat-form-field-appearance-fill .mat-mdc-text-field-wrapper .mat-mdc-form-field-flex {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .datepicker_custom_input .mat-form-field-appearance-fill .mat-mdc-text-field-wrapper .mat-mdc-form-field-flex .mat-mdc-form-field-infix,
    ${D} .datepicker_custom_input .mat-form-field-appearance-fill .mat-mdc-text-field-wrapper .mat-mdc-form-field-flex .mat-mdc-form-field-infix input {
        color: var(--hero-dm-text) !important;
    }

    ${D} .datepicker_custom_input .mat-form-field-appearance-fill .mat-mdc-text-field-wrapper .mat-mdc-form-field-flex .mat-mdc-form-field-icon-suffix button {
        color: var(--hero-dm-link) !important;
    }

    ${D} .employee-group > div {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .employee-group input {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .employee-group .employee-result > div .model-item {
        background-color: rgba(110, 168, 254, 0.16) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .schedule-error {
        color: #ff9c94 !important;
    }

    ${D} .settings-view .subject-component .subjectInfo li {
        color: var(--hero-dm-text) !important;
    }

    ${D} .selected-wrapper .selected-list,
    ${D} .selected-list {
        background-color: var(--hero-dm-surface) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .selected-list .item.header {
        background-color: var(--hero-dm-surface-alt) !important;
        border-bottom: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .selected-list .item.header .sort_column,
    ${D} .selected-list .item.header .label-radio-field > span {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .selected-list .item:not(.header) {
        color: var(--hero-dm-text) !important;
        border-bottom: 1px solid var(--hero-dm-border-subtle) !important;
    }

    ${D} .selected-list .item:not(.header):hover {
        background-color: var(--hero-dm-surface-hover) !important;
    }

    ${D} .selected-list .item:not(.header) .learner-name-wrapper,
    ${D} .selected-list .item:not(.header) span {
        color: var(--hero-dm-text) !important;
    }

    ${D} .selected-list .item.highlighted,
    ${D} .selected-list .item.conflict.highlighted {
        background-color: rgba(45, 103, 196, 0.24) !important;
    }

    ${D} .selected-list .item.conflict {
        background-color: rgba(211, 47, 47, 0.14) !important;
        color: #ff8a80 !important;
    }

    ${D} .selected-list .item.conflict span {
        color: #ff8a80 !important;
    }

    ${D} .selected-list .item .lessons_type span,
    ${D} .selected-list .item.conflict .lessons_type span,
    ${D} .selected-list .item .lessons_type span.disabled,
    ${D} .lessons_type span {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-muted) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .selected-list .item .lessons_type span.active,
    ${D} .selected-list .item.conflict .lessons_type span.active,
    ${D} .lessons_type span.active {
        background-color: #1f3320 !important;
        color: #7ee787 !important;
        border: 1px solid #37603c !important;
    }

    ${D} .learner-name-wrapper svg {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} .selected-wrapper p {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .scheduling-main .stream-view > .panel-controls button,
    ${D} .viewTableWrapper--form > .panel-controls button {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .scheduling-main .stream-view > .panel-controls button svg,
    ${D} .viewTableWrapper--form > .panel-controls button svg {
        fill: var(--hero-dm-text) !important;
    }

    ${D} .scheduling-main .stream-view > .panel-controls button:hover:not([disabled]),
    ${D} .viewTableWrapper--form > .panel-controls button:hover:not([disabled]) {
        background-color: rgba(45, 103, 196, 0.24) !important;
        border-color: var(--hero-dm-link) !important;
    }

    ${D} .scheduling-main .stream-view > .panel-controls button:hover:not([disabled]) svg,
    ${D} .viewTableWrapper--form > .panel-controls button:hover:not([disabled]) svg {
        fill: var(--hero-dm-link-hover) !important;
    }

    ${D} .scheduling-main .stream-view > .panel-controls button[disabled],
    ${D} .viewTableWrapper--form > .panel-controls button[disabled] {
        background-color: #191f29 !important;
        border-color: var(--hero-dm-border-subtle) !important;
        opacity: 0.55;
    }

    ${D} .scheduling-main .stream-view > .panel-controls button[disabled] svg,
    ${D} .viewTableWrapper--form > .panel-controls button[disabled] svg {
        fill: #5e6a7d !important;
    }

    /* Дашборд (/ru/site/dashboard) */
    ${D} .main-info-block--list li:not(.progress-round) {
        background-color: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        border-left-color: #4d6280 !important;
        box-shadow: 0 6px 16px rgba(0, 0, 0, 0.24) !important;
    }

    ${D} .main-info-block--list li.progress-round {
        background: transparent !important;
        border: none !important;
        box-shadow: none !important;
    }

    ${D} .main-info-block--list li > span {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .main-info-block--list li > p {
        color: var(--hero-dm-text) !important;
    }

    ${D} .main-info-block--list li > p > span {
        background-color: rgba(120, 170, 0, 0.18) !important;
        color: #9be9a8 !important;
    }

    ${D} .main-info-block--list li > p > span > svg {
        fill: #9be9a8 !important;
    }

    ${D} .main-info-block--list li > p > span.minus {
        background-color: rgba(235, 87, 87, 0.18) !important;
        color: #ff8c82 !important;
    }

    ${D} .main-info-block--list li > p > span.minus > svg {
        fill: #ff8c82 !important;
    }

    ${D} .chart-box {
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.32) !important;
    }

    ${D} .chart-title {
        background-color: var(--hero-dm-surface-alt) !important;
        box-shadow: none !important;
    }

    ${D} .chart-title h2 {
        color: var(--hero-dm-text) !important;
    }

    ${D} .chart-title hr {
        background: var(--hero-dm-border) !important;
    }

    ${D} .chart-title span {
        color: var(--hero-dm-text-muted) !important;
    }

    /* Карты мира Google GeoChart */
    ${D} .chart-wrapper svg rect[fill="#ffffff"] {
        fill: var(--hero-dm-surface) !important;
    }

    ${D} .chart-wrapper svg path[fill="#f5f5f5"] {
        fill: #273142 !important;
        stroke: #3a475e !important;
    }

    ${D} .chart-wrapper svg path[stroke="#dddddd"] {
        stroke: #3a475e !important;
    }

    ${D} .chart-wrapper svg pattern rect[fill="#cccccc"] {
        fill: #39465c !important;
    }

    ${D} .chart-wrapper svg pattern g[stroke="#f5f5f5"] {
        stroke: #273142 !important;
    }

    ${D} .chart-wrapper svg text[stroke="#ffffff"] {
        stroke: var(--hero-dm-surface) !important;
        fill: var(--hero-dm-surface) !important;
    }

    ${D} .chart-wrapper svg text[fill="#000000"][stroke="none"] {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} div.google-visualization-tooltip {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} div.google-visualization-tooltip span,
    ${D} div.google-visualization-tooltip li {
        color: var(--hero-dm-text) !important;
    }

    /* Графики Chart.js (#w0, #w1) и их тултипы */
    ${D} .chart-box .chart-wrapper canvas.chartjs-render-monitor {
        filter: invert(0.88) hue-rotate(180deg) brightness(1.12);
    }

    ${D} .chartjs-tooltip {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.5) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .chartjs-tooltip.bottom-arrow::before {
        background: var(--hero-dm-surface-alt) !important;
        border-right: 1px solid var(--hero-dm-border);
        border-bottom: 1px solid var(--hero-dm-border);
    }

    ${D} .chartjs-tooltip .tooltip-row p {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .chartjs-tooltip .tooltip-row .tooltip-value {
        color: var(--hero-dm-text) !important;
    }

    /* Информация по общежитиям (/ru/dormitory/*) и календарь Angular Material */
    ${D} .dormitory-analytics__left,
    ${D} .dormitory-analytics__center,
    ${D} .dormitory-analytics__right {
        background: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .list-dormitory__header {
        background: var(--hero-dm-surface) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} app-list-dormitory .default-form-list-d .positions-calendar .calendar-input-custom,
    ${D} .calendar-customize .positions-calendar .calendar-input-custom {
        background: var(--hero-dm-input-bg) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .positions-calendar .calendar-input-custom:hover {
        border-color: #465772 !important;
        box-shadow: none !important;
    }

    ${D} .positions-calendar .position-btn-calendar svg path {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} .positions-calendar .position-btn-calendar:hover svg path {
        fill: var(--hero-dm-link-hover) !important;
    }

    ${D} .list-dormitory__list {
        background: var(--hero-dm-surface) !important;
        scrollbar-color: #3a4659 #151921;
    }

    ${D} .list-dormitory__list .list-name {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        box-shadow: 0 4px 8px rgba(0, 0, 0, 0.3) !important;
        border-bottom: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .list-dormitory__list .list-item-d {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .list-dormitory__list .list-item-d:hover {
        background: var(--hero-dm-surface-hover) !important;
    }

    ${D} .list-dormitory__list .list-item-d.active-item {
        background: rgba(45, 103, 196, 0.25) !important;
    }

    ${D} .list-dormitory__list .list-item-d__nane,
    ${D} .list-dormitory__list .list-item-d__count .__count-seats {
        color: var(--hero-dm-text) !important;
    }

    ${D} .list-dormitory__list .list-item-d__count .__count-img {
        filter: brightness(0) invert(0.8);
    }

    ${D} .info-dormitory__header {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .info-dormitory__header .__header-name,
    ${D} .info-dormitory .empty_room__text,
    ${D} .info-dormitory .no-data__text {
        color: var(--hero-dm-text) !important;
    }

    ${D} .info-dormitory__header .__header-info .-info-busy {
        background: rgba(209, 65, 36, 0.16) !important;
        color: #ff8a75 !important;
    }

    ${D} .info-dormitory__header .__header-info .-info-reserved {
        background: rgba(255, 181, 0, 0.16) !important;
        color: #ffd166 !important;
    }

    ${D} .info-dormitory__header .__header-info .-info-free {
        background: rgba(120, 170, 0, 0.18) !important;
        color: #9be9a8 !important;
    }

    ${D} .info-dormitory__floor .__floor-item {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .info-dormitory__floor .__floor-item:hover {
        background: var(--hero-dm-surface-hover) !important;
        border-color: #465772 !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .info-dormitory__floor .__floor-item.active-floor {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .info-dormitory .progress-bar-d {
        background-color: var(--hero-dm-surface-alt) !important;
    }

    ${D} .info-dormitory .__progress-bar-name .bar-name-f {
        color: #86d947 !important;
    }

    ${D} .info-dormitory-content__list-room,
    ${D} .info-dormitory-content__list-room .__list-room-content {
        scrollbar-color: #3a4659 #151921;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item {
        background: var(--hero-dm-surface-alt) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item:hover {
        background: var(--hero-dm-surface-hover) !important;
        border-color: var(--hero-dm-link) !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item.active-room {
        background: rgba(45, 103, 196, 0.24) !important;
        border-color: var(--hero-dm-link) !important;
        box-shadow: 0 0 0 1px rgba(110, 168, 254, 0.4), 0 6px 16px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item .room-name span {
        color: var(--hero-dm-text) !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item .room-place .room-place-item .place-num {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item .room-place .room-place-item .place-busy {
        background: rgba(209, 65, 36, 0.32) !important;
        border-color: #e05a3f !important;
        color: #ffffff !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item .room-place .room-place-item .place-reserved {
        background: rgba(255, 181, 0, 0.28) !important;
        border-color: #ffb500 !important;
        color: #ffffff !important;
    }

    ${D} .info-dormitory .__list-room-content .__list-room-item .room-place .room-place-item .place-free {
        background: rgba(120, 170, 0, 0.28) !important;
        border-color: #78aa00 !important;
    }

    ${D} .users-room__header {
        color: var(--hero-dm-text) !important;
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .users-room__list .list-user {
        border-bottom-color: var(--hero-dm-border-subtle) !important;
    }

    ${D} .users-room__list .list-user .users-place-free {
        color: #9be9a8 !important;
    }

    ${D} .users-room__list .list-user .users-place-busy {
        color: #ff8a75 !important;
    }

    ${D} .users-room__list .list-user .users-place-reserved {
        color: #ffd166 !important;
    }

    ${D} .users-room__no-users .no-users-text {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .tooltip-text-dormitory,
    ${D} .tooltip-text-dormitory .mdc-tooltip__surface {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content {
        background-color: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar .mat-calendar-header {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-table-header,
    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-table-header th,
    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-table-header th span,
    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-body-label {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-table-header-divider::after {
        background: var(--hero-dm-border) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-body-active {
        background-color: transparent !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-body-cell .mat-calendar-body-cell-content {
        color: var(--hero-dm-text) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-body-cell .mat-calendar-body-today:not(.mat-calendar-body-selected) {
        background: var(--hero-dm-surface-hover) !important;
        border: 1px solid var(--hero-dm-link) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-body-selected {
        background-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-mdc-button,
    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-mdc-icon-button {
        background: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-arrow {
        fill: var(--hero-dm-text-secondary) !important;
    }

    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-previous-button::after,
    ${D} .cdk-overlay-pane .mat-datepicker-content .mat-calendar-next-button::after {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .cdk-overlay-pane .mat-calendar-body-in-range::before {
        background: rgba(45, 103, 196, 0.22) !important;
    }

    ${D} .multi-calendar,
    ${D} .mat-date-range-input-container {
        background: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    /* Экзаменационное тестирование (/ru/quiz-exam/*) и .invo-filter-wrap */
    ${D} .quiz-index-hidden-filter .quiz-left-filter,
    ${D} .quiz-index-hidden-filter .quiz-left-content {
        background: transparent !important;
    }

    ${D} .quiz-type-search {
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35) !important;
    }

    ${D} .quiz-index .form-group {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .quiz-index .form-group.filter-btn,
    ${D} .quiz-index .form-group.filter-btn:hover,
    ${D} .quiz-index .form-group.filter-btn.active {
        background: transparent !important;
        border: none !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .quiz-index .filter-btn .create-btn.search {
        background-color: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
    }

    ${D} .quiz-index .filter-btn .create-btn.search:hover,
    ${D} .quiz-index .filter-btn .create-btn.search:focus {
        background-color: var(--hero-dm-accent-hover) !important;
        border-color: var(--hero-dm-accent-hover) !important;
        color: #ffffff !important;
    }

    ${D} .quiz-index-content .quiz-left-filter-visual {
        border: 1px solid var(--hero-dm-border) !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4) !important;
    }

    ${D} .quiz-index-content .quiz-left-filter-visual:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        box-shadow: 0 0 0 2px var(--hero-dm-link) !important;
    }

    ${D} .quiz-index-content .quiz-left-filter-visual .icon-options,
    ${D} .quiz-index-content .quiz-left-filter .quiz-left-filter-hidden .icon-close {
        filter: brightness(0) invert(0.82);
    }

    ${D} .invo-filter-wrap {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .invo-filter-wrap > span {
        color: var(--hero-dm-text) !important;
    }

    ${D} .invo-filter-wrap > i {
        color: var(--hero-dm-text-muted) !important;
    }

    ${D} .invo-filter-wrap > button {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .invo-filter-wrap > .filter-result-column > input {
        background-color: var(--hero-dm-input-bg) !important;
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .quiz-question-block .quiz-question-first-row {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .quiz-question-block .question-description .quiz-question-text,
    ${D} .quiz-question-block .question-text,
    ${D} .quiz-question-block .question-text-description {
        color: var(--hero-dm-text) !important;
    }

    ${D} .quiz-question-block .number-of-points .number-of-points-text {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .quiz-question-block .number-of-points .points-for-answer {
        border-color: var(--hero-dm-border) !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    /* Результаты экзаменов (/ru/quiz-result/view*) и прокторинг */
    ${D} .view-quiz-result-proctoring {
        background: var(--hero-dm-surface) !important;
        border: 1px solid var(--hero-dm-border) !important;
        color: var(--hero-dm-text) !important;
    }

    ${D} .quiz-result-view-menu-block .customNavTabs li.active {
        background: rgba(45, 103, 196, 0.22) !important;
        box-shadow: inset 0 -2px 0 var(--hero-dm-link) !important;
    }

    ${D} .quiz-result-view-menu-block .customNavTabs li:hover {
        background: var(--hero-dm-surface-hover) !important;
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .viewTableWrapper--title::after {
        border-bottom-color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .viewTableWrapper.not-footer.active .viewTableWrapper--title::after,
    ${D} .viewTableWrapper.active .viewTableWrapper--title::after {
        border-top-color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .hand-check-info {
        background: rgba(209, 65, 36, 0.18) !important;
        border: 1px solid rgba(209, 65, 36, 0.35) !important;
        color: #ffb3a7 !important;
    }

    ${D} .hand-check-info span {
        color: #ffb3a7 !important;
    }

    ${D} .resultant-testing-visual__header {
        border-bottom-color: var(--hero-dm-border) !important;
    }

    ${D} .view-quiz-result-answer-short-header .resultant-testing-visual__header-text {
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} .view-quiz-result-answer-short-content {
        border-bottom: 1px solid var(--hero-dm-border-subtle);
    }

    ${D} .view-quiz-result-answer-short-content:last-of-type {
        border-bottom: none;
    }

    ${D} .view-quiz-result-answer-short-content .item,
    ${D} .view-quiz-result-answer-short-content .item .text-number {
        color: var(--hero-dm-text) !important;
    }

    ${D} .view-quiz-result-proctoring .general-report-info__position.quiz-question-block {
        background-color: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .select-v {
        color: #e4ebf5 !important;
    }

    ${D} .user-answer-correct-type-3 ~ .select-v {
        color: #7ee787 !important;
    }

    ${D} .quiz-answer-variant0 .checkbox-radio__label-3,
    ${D} .quiz-answer-variant0 .checkbox-radio__label-3 p,
    ${D} .quiz-answer-variant0 .checkbox-radio__label-3 span,
    ${D} .quiz-answer-variant0 .checkbox-radio__label-2,
    ${D} .quiz-answer-variant0 .checkbox-radio__label-2 span,
    ${D} .quiz-answer-variant0 .checkbox-radio__label-2 p {
        color: var(--hero-dm-link) !important;
    }

    ${D} .user-question-correct-status-1,
    ${D} .right__question,
    ${D} .check-status.check-status-1 {
        color: #86d947 !important;
    }

    ${D} .user-question-correct-status-2,
    ${D} .wrong__question {
        color: #ff7b72 !important;
    }

    ${D} .user-question-correct-status-3 {
        color: #ffa657 !important;
    }

    ${D} .user-question-correct-status-4,
    ${D} .unverified__question {
        color: var(--hero-dm-link) !important;
    }

    ${D} .view-quiz-result-proctoring .question-text table th {
        background: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text-secondary) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .view-quiz-result-proctoring .question-text table td,
    ${D} .view-quiz-result-proctoring .question-text table td:first-child {
        background: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .photo-report-visual__block-left-descriptions,
    ${D} .photo-report-visual__block-right-descriptions {
        background: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    ${D} .photo-report-visual__block-left-descriptions-text,
    ${D} .photo-report-visual__block-right-descriptions-text {
        color: var(--hero-dm-link-hover) !important;
    }

    ${D} .photo-report-visual__liner {
        border-color: var(--hero-dm-border) !important;
    }

    ${D} .photo-report-visual__position-icon {
        background: var(--hero-dm-surface-alt) !important;
        border: 1px solid var(--hero-dm-border) !important;
    }

    /* Акцентное выделение отмеченных чекбоксом строк (светлая и тёмная темы) */
    html:not(.${DARK_CLASS}) .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked),
    html:not(.${DARK_CLASS}) .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    html:not(.${DARK_CLASS}) table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked),
    html:not(.${DARK_CLASS}) table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):nth-child(even):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="selection"],
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="learner_id"],
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):not(:hover):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="mark"],
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked),
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked) .new-grid-attach,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked) .new-grid-normal,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path),
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path) .new-grid-attach,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path) .new-grid-normal {
        background-color: #e6f0ff !important;
    }

    html:not(.${DARK_CLASS}) .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover,
    html:not(.${DARK_CLASS}) .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td,
    html:not(.${DARK_CLASS}) table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover,
    html:not(.${DARK_CLASS}) table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td,
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td,
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td[data-hero-col="selection"],
    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td[data-hero-col="learner_id"],
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked):hover,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked):hover .new-grid-attach,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked):hover .new-grid-normal,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path):hover,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path):hover .new-grid-attach,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path):hover .new-grid-normal {
        background-color: #d9e8ff !important;
    }

    html:not(.${DARK_CLASS}) .grid-view table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td:first-child,
    html:not(.${DARK_CLASS}) table.table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td:first-child,
    html:not(.${DARK_CLASS}) .gradebook-view .container-table table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td:first-child,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(input[type="checkbox"]:checked) .new-grid-attach,
    html:not(.${DARK_CLASS}) .new-grid__table-t:has(svg.checkbox-item path) .new-grid-attach {
        box-shadow: inset 3px 0 0 #2d67c4 !important;
    }

    html:not(.${DARK_CLASS}) .gradebook-view.hero-gb-compact .container-table table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="learner_id"]:first-child {
        box-shadow: inset 3px 0 0 #2d67c4, 2px 0 4px -1px rgba(25, 29, 34, 0.08) !important;
    }

    ${D} .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked),
    ${D} .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    ${D} table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked),
    ${D} table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):nth-child(even):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="learner_id"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):not(:hover):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="mark"],
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked),
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked) .new-grid-attach,
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked) .new-grid-normal,
    ${D} .new-grid__table-t:has(svg.checkbox-item path),
    ${D} .new-grid__table-t:has(svg.checkbox-item path) .new-grid-attach,
    ${D} .new-grid__table-t:has(svg.checkbox-item path) .new-grid-normal {
        background-color: #1e2d45 !important;
    }

    ${D} .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover,
    ${D} .grid-view table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td,
    ${D} table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover,
    ${D} table.table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td,
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td[data-hero-col="selection"],
    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:not(.hero-gb-rd-fail):has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked):hover > td[data-hero-col="learner_id"],
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked):hover,
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked):hover .new-grid-attach,
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked):hover .new-grid-normal,
    ${D} .new-grid__table-t:has(svg.checkbox-item path):hover,
    ${D} .new-grid__table-t:has(svg.checkbox-item path):hover .new-grid-attach,
    ${D} .new-grid__table-t:has(svg.checkbox-item path):hover .new-grid-normal {
        background-color: #253754 !important;
    }

    ${D} .grid-view table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td:first-child,
    ${D} table.table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td:first-child,
    ${D} .gradebook-view .container-table table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td:first-child,
    ${D} .new-grid__table-t:has(input[type="checkbox"]:checked) .new-grid-attach,
    ${D} .new-grid__table-t:has(svg.checkbox-item path) .new-grid-attach {
        box-shadow: inset 3px 0 0 #6ea8fe !important;
    }

    ${D} .gradebook-view.hero-gb-compact .container-table table tbody tr:has(> td:first-child input[type="checkbox"]:checked, > td input[type="checkbox"][name="selection[]"]:checked, > td input[type="checkbox"].kv-row-checkbox:checked) > td[data-hero-col="learner_id"]:first-child {
        box-shadow: inset 3px 0 0 #6ea8fe, 2px 0 6px -1px rgba(0, 0, 0, 0.45) !important;
    }
}
`;
}

function buildEmbeddedFrameStyles() {
    const D = `html.${DARK_CLASS}`;

    return `
@media screen {
    ${D} {
        color-scheme: dark;
        background-color: #13171e !important;
    }

    ${D} body {
        background-color: #13171e !important;
        color: #191d22 !important;
    }

    ${D} .main,
    ${D} .general-block {
        background-color: #ffffff;
        color: #191d22;
        color-scheme: light;
    }
}
`;
}

function syncSameOriginIframes(enabled) {
    document.querySelectorAll('iframe').forEach((iframe) => {
        try {
            const doc = iframe.contentDocument;
            if (!doc || !doc.documentElement) return;
            const features = doc.documentElement.dataset.heroNavFeatures || '';
            if (!features.includes('dark-mode')) return;
            doc.documentElement.classList.toggle(DARK_CLASS, enabled);
            doc.documentElement.style.colorScheme = enabled ? 'dark' : '';
        } catch (_) {
            // Игнорируем cross-origin iframe
        }
    });
}

export function initDarkMode(path) {
    const root = document.documentElement;
    const isEmbeddedFrame = window.self !== window.top;

    if (!isEmbeddedFrame && (PRINT_PATH_RE.test(path) || DOC_PREVIEW_PATH_RE.test(path))) {
        if (root) {
            root.classList.remove(DARK_CLASS);
            root.style.colorScheme = '';
        }
        registerDebugState('darkMode', () => ({
            enabled: false,
            isPrintPage: true,
            isEmbeddedFrame: false,
            toggleMounted: false,
        }));
        return false;
    }

    let enabled = isDarkEnabled();

    function applyTheme(nextEnabled) {
        enabled = Boolean(nextEnabled);
        if (root) {
            root.classList.toggle(DARK_CLASS, enabled);
            root.style.colorScheme = enabled ? 'dark' : '';
        }
        if (!isEmbeddedFrame) {
            updateToggleButton();
            syncSameOriginIframes(enabled);
        }
    }

    if (isEmbeddedFrame) {
        applyTheme(enabled);
        addStyle(buildEmbeddedFrameStyles());

        window.addEventListener('storage', (e) => {
            if (e.key === STORAGE_KEY) {
                applyTheme(e.newValue === '1');
            }
        });

        registerDebugState('darkMode', () => ({
            enabled,
            isPrintPage: false,
            isEmbeddedFrame: true,
            toggleMounted: false,
        }));

        return true;
    }

    function updateToggleButton() {
        const btn = document.getElementById(TOGGLE_BTN_ID);
        if (!btn) return;

        const label = enabled ? 'Выключить ночной режим' : 'Включить ночной режим';
        btn.classList.toggle('is-active', enabled);
        btn.setAttribute('aria-pressed', String(enabled));
        btn.setAttribute('aria-label', label);
        btn.title = label;
        btn.innerHTML = enabled ? SUN_ICON_SVG : MOON_ICON_SVG;
    }

    function mountToggle(sidenavHeader) {
        if (!sidenavHeader || document.getElementById(TOGGLE_BTN_ID)) {
            updateToggleButton();
            return;
        }

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.id = TOGGLE_BTN_ID;
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const next = !enabled;
            saveDarkEnabled(next);
            applyTheme(next);
        });

        const anchor =
            sidenavHeader.querySelector('#lang-select') ||
            sidenavHeader.querySelector('.select2-container') ||
            sidenavHeader.querySelector('.search-block');

        if (anchor) {
            sidenavHeader.insertBefore(btn, anchor);
        } else {
            sidenavHeader.appendChild(btn);
        }

        updateToggleButton();
    }

    applyTheme(enabled);
    addStyle(buildStyles());

    window.addEventListener('storage', (e) => {
        if (e.key === STORAGE_KEY) {
            applyTheme(e.newValue === '1');
        }
    });

    registerDebugState('darkMode', () => ({
        enabled,
        isPrintPage: false,
        isEmbeddedFrame: false,
        toggleMounted: Boolean(document.getElementById(TOGGLE_BTN_ID)),
    }));

    waitForElement('#slide-out .sidenav-header', mountToggle);
    return true;
}
