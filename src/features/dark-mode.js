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
    ${D} .academic-calendar .academic-calendar__info-list .academic-calendar__info {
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
    }

    ${D} .ng-dropdown-panel .ng-dropdown-panel-items .ng-option {
        background-color: var(--hero-dm-surface) !important;
        color: var(--hero-dm-text) !important;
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
