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

    ${D} .page-content a:not(.create-btn):not(.btn):not(.scoring_status_container):not(.hero-nav-btn),
    ${D} .modal a:not(.create-btn):not(.btn) {
        color: var(--hero-dm-link);
    }

    ${D} .page-content a:not(.create-btn):not(.btn):not(.scoring_status_container):not(.hero-nav-btn):hover,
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
    ${D} #search-table-flexbox a:hover {
        background-color: var(--hero-dm-surface-hover) !important;
        color: #ffffff !important;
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
        color: var(--hero-dm-text) !important;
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
    ${D} .page-content .select2-container--material .select2-selection,
    ${D} .modal .select2-container--default .select2-selection,
    ${D} .modal .select2-container--bootstrap .select2-selection,
    ${D} .modal .select2-container--krajee .select2-selection,
    ${D} .modal .select2-container--material .select2-selection {
        background-color: var(--hero-dm-input-bg) !important;
        color: var(--hero-dm-text) !important;
        border: 1px solid var(--hero-dm-border) !important;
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

    ${D} .select2-results__option {
        color: var(--hero-dm-text) !important;
    }

    ${D} .select2-container--default .select2-results__option[aria-selected="true"],
    ${D} .select2-container--material .select2-results__option[aria-selected="true"],
    ${D} .select2-container--bootstrap .select2-results__option[aria-selected="true"],
    ${D} .select2-container--krajee .select2-results__option[aria-selected="true"] {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-link) !important;
    }

    ${D} .select2-container .select2-results__option--highlighted[aria-selected],
    ${D} .select2-container .select2-results__option--highlighted {
        background-color: var(--hero-dm-accent) !important;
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

    ${D} .invo-filter-select li:hover {
        background-color: var(--hero-dm-surface-hover) !important;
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
    ${D} .dropdown-menu > li > a:hover,
    ${D} .btn-dropdown > ul li:hover {
        background-color: var(--hero-dm-surface-hover) !important;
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
    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__info,
    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__list {
        background-color: var(--hero-dm-surface-alt) !important;
        color: var(--hero-dm-text) !important;
        border-color: var(--hero-dm-border) !important;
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

    ${D} #hero-gb-select-waiting {
        background: var(--hero-dm-surface-alt) !important;
        border-color: #465772 !important;
        color: var(--hero-dm-text-secondary) !important;
    }

    ${D} #hero-gb-select-waiting:hover:not(:disabled) {
        background: #364459 !important;
        border-color: #5b6f8f !important;
        color: #ffffff !important;
    }

    ${D} #hero-gb-select-waiting.is-active {
        background: var(--hero-dm-accent) !important;
        border-color: var(--hero-dm-accent) !important;
        color: #ffffff !important;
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
