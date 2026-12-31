// ==UserScript==
// @name         Hero.Study навигация+
// @namespace    Violentmonkey Scripts
// @version      1.15.0
// @author       Steam-G
// @description  Добавляет кнопки с иконками, стилизация, всплывающие подсказки сверху, транслитерацию ФИО, быстрые и ускоренные каскадные кнопки рейтингов, быстрый переход в транскриптах, компактную таблицу ведомости, компактный вид ИУП, компактный вид транскрипта, создание справок и ночной режим
// @match        https://admin.aogu.hero.study/*
// @grant        GM_addStyle
// @grant        GM_notification
// @run-at       document-start
// ==/UserScript==

(function() {
	"use strict";
	var stateGetters = new Map();
	var listenerAttached = false;
	function registerDebugState(key, getter) {
		stateGetters.set(key, getter);
	}
	function initDebugBridge(version, activeFeatures) {
		const root = document.documentElement;
		if (!root) return;
		root.dataset.heroNavVersion = version;
		root.dataset.heroNavFeatures = activeFeatures.join(",");
		if (listenerAttached) return;
		listenerAttached = true;
		document.addEventListener("hero-study:inspect", () => {
			const state = {};
			stateGetters.forEach((getter, key) => {
				try {
					state[key] = getter();
				} catch (err) {
					state[key] = { error: err instanceof Error ? err.message : String(err) };
				}
			});
			const snapshot = {
				version,
				path: window.location.pathname,
				activeFeatures,
				state,
				timestamp: new Date().toISOString()
			};
			root.dataset.heroNavDebug = JSON.stringify(snapshot);
			console.info("[Hero.Study навигация+]", snapshot);
		});
	}
	function waitForElement(selector, callback) {
		const existing = document.querySelector(selector);
		if (existing) {
			callback(existing);
			return;
		}
		const targetNode = document.body || document.documentElement;
		const observerOptions = {
			childList: true,
			subtree: true
		};
		const observer = new MutationObserver(() => {
			const el = document.querySelector(selector);
			if (el) {
				observer.disconnect();
				callback(el);
			}
		});
		observer.observe(targetNode, observerOptions);
	}
	function findInputByLabel(root, labelText) {
		const target = labelText.trim().toLowerCase();
		const label = Array.from(root.querySelectorAll("label")).find((lbl) => {
			return lbl.textContent.replace(/\*/g, "").replace(/\s+/g, " ").trim().toLowerCase() === target;
		});
		if (!label) return null;
		if (label.htmlFor) {
			const byFor = document.getElementById(label.htmlFor);
			if (byFor) return byFor;
		}
		const container = label.closest(".form-group, [class*=\"col-\"]") || label.parentElement;
		return container ? container.querySelector("input, textarea") : null;
	}
	function addStyle(css) {
		if (typeof GM_addStyle === "function") {
			GM_addStyle(css);
			return;
		}
		const style = document.createElement("style");
		style.textContent = css;
		(document.head || document.documentElement).appendChild(style);
	}
	function notify(options) {
		if (typeof GM_notification !== "function") return;
		try {
			GM_notification(options);
		} catch (_) {}
	}
	var STORAGE_KEY$4 = "hero-study-dark-mode";
	var DARK_CLASS = "hero-dark-mode";
	var TOGGLE_BTN_ID = "hero-dark-mode-toggle";
	var PRINT_PATH_RE = /\/print(?:\/|$|\?)/i;
	var DOC_PREVIEW_PATH_RE = /\/transcript-view(?:\/|$|\?)/i;
	var MOON_ICON_SVG = `
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
</svg>`.trim();
	var SUN_ICON_SVG = `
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
			return localStorage.getItem(STORAGE_KEY$4) === "1";
		} catch (_) {
			return false;
		}
	}
	function saveDarkEnabled(enabled) {
		try {
			localStorage.setItem(STORAGE_KEY$4, enabled ? "1" : "0");
		} catch (_) {}
	}
	function buildStyles$5() {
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
		document.querySelectorAll("iframe").forEach((iframe) => {
			try {
				const doc = iframe.contentDocument;
				if (!doc || !doc.documentElement) return;
				if (!(doc.documentElement.dataset.heroNavFeatures || "").includes("dark-mode")) return;
				doc.documentElement.classList.toggle(DARK_CLASS, enabled);
				doc.documentElement.style.colorScheme = enabled ? "dark" : "";
			} catch (_) {}
		});
	}
	function initDarkMode(path) {
		const root = document.documentElement;
		const isEmbeddedFrame = window.self !== window.top;
		if (!isEmbeddedFrame && (PRINT_PATH_RE.test(path) || DOC_PREVIEW_PATH_RE.test(path))) {
			if (root) {
				root.classList.remove(DARK_CLASS);
				root.style.colorScheme = "";
			}
			registerDebugState("darkMode", () => ({
				enabled: false,
				isPrintPage: true,
				isEmbeddedFrame: false,
				toggleMounted: false
			}));
			return false;
		}
		let enabled = isDarkEnabled();
		function applyTheme(nextEnabled) {
			enabled = Boolean(nextEnabled);
			if (root) {
				root.classList.toggle(DARK_CLASS, enabled);
				root.style.colorScheme = enabled ? "dark" : "";
			}
			if (!isEmbeddedFrame) {
				updateToggleButton();
				syncSameOriginIframes(enabled);
			}
		}
		if (isEmbeddedFrame) {
			applyTheme(enabled);
			addStyle(buildEmbeddedFrameStyles());
			window.addEventListener("storage", (e) => {
				if (e.key === STORAGE_KEY$4) applyTheme(e.newValue === "1");
			});
			registerDebugState("darkMode", () => ({
				enabled,
				isPrintPage: false,
				isEmbeddedFrame: true,
				toggleMounted: false
			}));
			return true;
		}
		function updateToggleButton() {
			const btn = document.getElementById(TOGGLE_BTN_ID);
			if (!btn) return;
			const label = enabled ? "Выключить ночной режим" : "Включить ночной режим";
			btn.classList.toggle("is-active", enabled);
			btn.setAttribute("aria-pressed", String(enabled));
			btn.setAttribute("aria-label", label);
			btn.title = label;
			btn.innerHTML = enabled ? SUN_ICON_SVG : MOON_ICON_SVG;
		}
		function mountToggle(sidenavHeader) {
			if (!sidenavHeader || document.getElementById(TOGGLE_BTN_ID)) {
				updateToggleButton();
				return;
			}
			const btn = document.createElement("button");
			btn.type = "button";
			btn.id = TOGGLE_BTN_ID;
			btn.addEventListener("click", (e) => {
				e.preventDefault();
				e.stopPropagation();
				const next = !enabled;
				saveDarkEnabled(next);
				applyTheme(next);
			});
			const anchor = sidenavHeader.querySelector("#lang-select") || sidenavHeader.querySelector(".select2-container") || sidenavHeader.querySelector(".search-block");
			if (anchor) sidenavHeader.insertBefore(btn, anchor);
			else sidenavHeader.appendChild(btn);
			updateToggleButton();
		}
		applyTheme(enabled);
		addStyle(buildStyles$5());
		window.addEventListener("storage", (e) => {
			if (e.key === STORAGE_KEY$4) applyTheme(e.newValue === "1");
		});
		registerDebugState("darkMode", () => ({
			enabled,
			isPrintPage: false,
			isEmbeddedFrame: false,
			toggleMounted: Boolean(document.getElementById(TOGGLE_BTN_ID))
		}));
		waitForElement("#slide-out .sidenav-header", mountToggle);
		return true;
	}
	function initDiplomPrint() {
		if (!window.location.href.includes("/ru/diplom/print")) return false;
		addStyle(".diplom-macros-free-text { white-space: normal !important; }");
		return true;
	}
	function initFastRatings(path) {
		if (!path.includes("/subject/view-content")) return false;
		const BATCH_CONCURRENCY = 4;
		const BATCH_START_DELAY = 60;
		const MAX_RETRIES = 1;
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
		registerDebugState("fastRatings", () => ({ ...batchState }));
		const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
		document.addEventListener("keydown", (e) => {
			if (e.key === "Escape" && batchState.running) batchState.cancelled = true;
		});
		async function updateRating(url, newRating, button, rowTextNode, retriesLeft = MAX_RETRIES) {
			const originalText = button.dataset.origText || button.innerText;
			clearTimeout(button._resetTimer);
			button.classList.remove("queued", "success", "error");
			button.classList.add("loading");
			button.innerText = "⏳";
			try {
				const getResp = await fetch(url, { credentials: "same-origin" });
				if (!getResp.ok) throw new Error(`GET ${getResp.status}`);
				const html = await getResp.text();
				const form = new DOMParser().parseFromString(html, "text/html").querySelector("form");
				if (!form) throw new Error("Форма не найдена");
				const formData = new FormData(form);
				formData.set("rating", newRating);
				const payload = new URLSearchParams(formData).toString();
				const postResp = await fetch(url, {
					method: "POST",
					headers: { "Content-Type": "application/x-www-form-urlencoded" },
					credentials: "same-origin",
					redirect: "manual",
					body: payload
				});
				if (postResp.ok || postResp.type === "opaqueredirect" || postResp.status === 302) {
					button.classList.remove("loading", "queued");
					button.classList.add("success");
					button.innerText = "✔";
					if (rowTextNode) rowTextNode.nodeValue = rowTextNode.nodeValue.replace(/Рейтинг\s*№\s*\d+/, `Рейтинг №${newRating}`);
					button._resetTimer = setTimeout(() => {
						button.classList.remove("success");
						button.innerText = originalText;
					}, 2e3);
					return true;
				} else throw new Error(`POST ${postResp.status}`);
			} catch (error) {
				if (retriesLeft > 0 && !batchState.cancelled) {
					await sleep(300);
					return updateRating(url, newRating, button, rowTextNode, retriesLeft - 1);
				}
				console.error("Ошибка при обновлении:", error);
				button.classList.remove("loading", "queued");
				button.classList.add("error");
				button.innerText = "✖";
				button._resetTimer = setTimeout(() => {
					button.classList.remove("error");
					button.innerText = originalText;
				}, 2e3);
				return false;
			}
		}
		function collectContiguousSiblings(startItem) {
			const isSingleLessonItem = (el) => el && el.tagName === startItem.tagName && el.querySelectorAll(".hero-fast-btn-group").length === 1;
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
			return [
				...prevItems.reverse(),
				startItem,
				...nextItems
			].map((el) => el.querySelector(".hero-fast-btn-group")).filter(Boolean);
		}
		function getBlockBtnGroups(startBtnGroup) {
			let item = startBtnGroup;
			while (item && item.parentElement && item.parentElement !== document.body) {
				const parent = item.parentElement;
				if (item.tagName === "LI" && (parent.tagName === "OL" || parent.tagName === "UL") && item.querySelectorAll(".hero-fast-btn-group").length === 1 && item.querySelector("a[href*=\"/lesson/update/\"]")) return collectContiguousSiblings(item);
				if (item.tagName !== "LI" && parent.querySelectorAll(".hero-fast-btn-group").length > 1 && item.querySelectorAll(".hero-fast-btn-group").length === 1) return collectContiguousSiblings(item);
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
			const orderedGroups = direction === "down" ? blockGroups.slice(startIndex) : blockGroups.slice(0, startIndex + 1).reverse();
			const alreadySetRegex = new RegExp(`Рейтинг\\s*№\\s*${targetRating}(?!\\d)`);
			const tasks = orderedGroups.map((group) => groupMetaMap.get(group)).filter((meta) => meta && !(meta.ratingTextNode && alreadySetRegex.test(meta.ratingTextNode.nodeValue))).map((meta) => ({
				meta,
				targetBtn: targetRating === "1" ? meta.btn1 : meta.btn2,
				started: false
			}));
			if (tasks.length === 0) return;
			batchState.running = true;
			batchState.cancelled = false;
			const origArrowText = triggerBtn.dataset.origText || triggerBtn.innerText;
			const origArrowTitle = triggerBtn.title;
			triggerBtn.classList.add("batch-stop");
			triggerBtn.innerText = "⏹";
			triggerBtn.title = "Остановить каскад (или нажмите Esc)";
			tasks.forEach(({ targetBtn }) => {
				clearTimeout(targetBtn._resetTimer);
				targetBtn.classList.remove("success", "error", "loading");
				targetBtn.classList.add("queued");
				targetBtn.innerText = "⏳";
			});
			let nextIndex = 0;
			const workerCount = Math.min(BATCH_CONCURRENCY, tasks.length);
			async function worker(workerId) {
				if (workerId > 0) await sleep(workerId * BATCH_START_DELAY);
				while (!batchState.cancelled) {
					const currentIdx = nextIndex++;
					if (currentIdx >= tasks.length) break;
					const task = tasks[currentIdx];
					task.started = true;
					task.meta.row.classList.add("hero-fast-row-active");
					try {
						await updateRating(task.meta.url, targetRating, task.targetBtn, task.meta.ratingTextNode);
					} finally {
						task.meta.row.classList.remove("hero-fast-row-active");
					}
					if (!batchState.cancelled) await sleep(BATCH_START_DELAY);
				}
			}
			try {
				await Promise.all(Array.from({ length: workerCount }, (_, id) => worker(id)));
			} finally {
				tasks.forEach((task) => {
					if (!task.started) {
						task.targetBtn.classList.remove("queued", "loading");
						task.targetBtn.innerText = task.targetBtn.dataset.origText || targetRating;
					}
				});
				triggerBtn.classList.remove("batch-stop");
				triggerBtn.innerText = origArrowText;
				triggerBtn.title = origArrowTitle;
				batchState.running = false;
				batchState.cancelled = false;
			}
		}
		function injectButtons() {
			document.querySelectorAll("a[href*=\"/lesson/update/\"]").forEach((link) => {
				let row = link.parentElement;
				while (row && row !== document.body && row.offsetWidth < 300) row = row.parentElement;
				if (!row || row === document.body) return;
				if (row.querySelector(".hero-fast-btn-group")) return;
				const walker = document.createTreeWalker(row, NodeFilter.SHOW_TEXT, null, false);
				let ratingTextNode = null;
				let currentNode;
				while (currentNode = walker.nextNode()) if (currentNode.nodeValue.includes("Рейтинг №")) {
					ratingTextNode = currentNode;
					break;
				}
				if (ratingTextNode) {
					const btnGroup = document.createElement("span");
					btnGroup.className = "hero-fast-btn-group";
					const makeBtn = (className, text, title) => {
						const btn = document.createElement("button");
						btn.type = "button";
						btn.className = `hero-fast-btn ${className}`;
						btn.innerText = text;
						btn.dataset.origText = text;
						btn.title = title;
						return btn;
					};
					const btnUp = makeBtn("btn-up", "↑", "Рейтинг 1 для этого занятия и всех выше в блоке (Esc — стоп)");
					const btn1 = makeBtn("btn-1", "1", "Установить Рейтинг 1");
					const btn2 = makeBtn("btn-2", "2", "Установить Рейтинг 2");
					const btnDown = makeBtn("btn-down", "↓", "Рейтинг 2 для этого занятия и всех ниже в блоке (Esc — стоп)");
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
					btnUp.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						runBatchRating(btnGroup, "1", "up", btnUp);
					};
					btn1.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						updateRating(link.href, "1", btn1, ratingTextNode);
					};
					btn2.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						updateRating(link.href, "2", btn2, ratingTextNode);
					};
					btnDown.onclick = function(e) {
						e.preventDefault();
						e.stopPropagation();
						runBatchRating(btnGroup, "2", "down", btnDown);
					};
				}
			});
		}
		setInterval(injectButtons, 1500);
		return true;
	}
	var STORAGE_KEY$3 = "hero-study-gradebook-compact";
	var COMPACT_CLASS$3 = "hero-gb-compact";
	var EMPTY_FILTERS_CLASS = "hero-gb-empty-filters";
	var TOOLBAR_CLASS$1 = "hero-gb-toolbar";
	var BTN_ID$3 = "hero-gb-compact-toggle";
	var FIO_LEFT_VAR = "--hero-gb-fio-left";
	var CONTAINER_WIDTH_VAR = "--hero-gb-container-w";
	var WAIT_BTN_ID = "hero-gb-select-waiting";
	var WAIT_WRAP_CLASS = "hero-gb-wait-wrap";
	var RD_FAIL_CLASS = "hero-gb-rd-fail";
	var RD_PASS_THRESHOLD = 50;
	var ABSENT_ZERO_BTN_ID = "hero-gb-fill-absent-zero";
	var MARK_FILLED_CLASS = "hero-gb-mark-filled";
	var FILL_STEP_DELAY_MS = 150;
	var FILL_HIGHLIGHT_MS = 2500;
	var FILL_DONE_BADGE_MS = 2e3;
	var ZERO_MARK_BTN_ID = "hero-gb-select-zero-mark";
	var ZERO_MARK_WRAP_CLASS = "hero-gb-zero-mark-wrap";
	var KNOWN_COLUMNS = new Set([
		"selection",
		"id",
		"learner_id",
		"status",
		"time",
		"rd",
		"appeal_old_mark",
		"appeal_mark",
		"mark",
		"comment",
		"comment_late",
		"absence_id",
		"siw_mark",
		"is_quiz",
		"previous_status",
		"qr_auto_set_status",
		"appeal_start",
		"change_source",
		"homework_mark"
	]);
	var COLUMN_WIDTHS = {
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
		homework_mark: 86
	};
	function buildColumnWidthRules$2() {
		const scope = `.gradebook-view.${COMPACT_CLASS$3} .container-table table`;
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
		return rules.join("\n");
	}
	function buildStyles$4() {
		const root = `.gradebook-view.${COMPACT_CLASS$3}`;
		const table = `${root} .container-table table`;
		return `
/* Кнопка переключения компактного вида (видна в обоих режимах) */
.gradebook-view .nav-btn-group.${TOOLBAR_CLASS$1} {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    flex-wrap: wrap !important;
}

#${BTN_ID$3} {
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

#${BTN_ID$3}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

#${BTN_ID$3}.is-active {
    background: #2d67c4;
    border-color: #2d67c4;
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(45, 103, 196, 0.25);
}

#${BTN_ID$3}.is-active:hover {
    background: #2355a6;
    border-color: #2355a6;
    color: #ffffff;
}

#${BTN_ID$3}::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #9aa5b5;
    flex-shrink: 0;
}

#${BTN_ID$3}.is-active::before {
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

${`${root} .container-table table:not(.fixed)`} {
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
${buildColumnWidthRules$2()}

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
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS} > td,
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:nth-child(even) > td,
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:not(:hover) > td[data-hero-col="mark"],
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="selection"],
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="learner_id"],
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:nth-child(even) > td[data-hero-col="selection"],
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:nth-child(even) > td[data-hero-col="learner_id"] {
    background-color: #fff1f2 !important;
}

.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS}:hover,
.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td,
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td,
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td[data-hero-col="selection"],
.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS}:hover > td[data-hero-col="learner_id"] {
    background-color: #ffe2e5 !important;
}

.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS} > td:first-child {
    box-shadow: inset 3px 0 0 #d14124 !important;
}

.gradebook-view.${COMPACT_CLASS$3} .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="learner_id"]:first-child {
    box-shadow: inset 3px 0 0 #d14124, 2px 0 4px -1px rgba(25, 29, 34, 0.08) !important;
}

.gradebook-view .container-table table tbody tr.${RD_FAIL_CLASS} > td[data-hero-col="rd"] {
    color: #c62828 !important;
    font-weight: 700 !important;
}
`;
	}
	function isCompactEnabled$3() {
		try {
			return localStorage.getItem(STORAGE_KEY$3) !== "0";
		} catch (_) {
			return true;
		}
	}
	function saveCompactEnabled$3(enabled) {
		try {
			localStorage.setItem(STORAGE_KEY$3, enabled ? "1" : "0");
		} catch (_) {}
	}
	function dispatchResizeSync$2() {
		window.dispatchEvent(new Event("resize"));
		requestAnimationFrame(() => {
			window.dispatchEvent(new Event("resize"));
		});
	}
	function detectColumnKey$1(th, sampleTd, dropMap, index) {
		if (dropMap.has(index)) {
			const key = dropMap.get(index);
			return KNOWN_COLUMNS.has(key) ? key : "other";
		}
		if (th?.querySelector("input[name=\"selection_all\"], input[type=\"checkbox\"].select-on-check-all") || sampleTd?.querySelector("input[name=\"selection[]\"], input[type=\"checkbox\"]")) return "selection";
		const sortAttr = th?.querySelector("a[data-sort]")?.getAttribute("data-sort")?.trim();
		if (sortAttr && KNOWN_COLUMNS.has(sortAttr)) return sortAttr;
		if (sampleTd) {
			if (sampleTd.classList.contains("status_column")) return "status";
			if (sampleTd.classList.contains("time")) return "time";
			if (sampleTd.classList.contains("change-status") || sampleTd.querySelector("input[name=\"mark\"]")) return "mark";
			if (sampleTd.classList.contains("add_comment_column")) return "comment";
			if (sampleTd.classList.contains("add_comment_late_column")) return "comment_late";
		}
		const text = (th?.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
		if (text === "рд") return "rd";
		if (text.includes("до апелл")) return "appeal_old_mark";
		if (text.includes("после апелл")) return "appeal_mark";
		return "other";
	}
	function isElementVisible$2(el) {
		if (!el) return false;
		return el.style.display !== "none" && getComputedStyle(el).display !== "none";
	}
	function buildColumnMap$1(view, mainTable) {
		const dropMap = new Map();
		view.querySelectorAll("#invoDropListColumn input[column]").forEach((input) => {
			const idx = Number(input.value);
			const col = input.getAttribute("column")?.trim();
			if (Number.isInteger(idx) && idx >= 0 && col) dropMap.set(idx, col);
		});
		const headRow = mainTable.querySelector("thead tr:first-child");
		if (!headRow) return [];
		const ths = Array.from(headRow.children);
		const sampleRow = mainTable.querySelector("tbody tr");
		const sampleTds = sampleRow ? Array.from(sampleRow.children) : [];
		return ths.map((th, i) => detectColumnKey$1(th, sampleTds[i], dropMap, i));
	}
	function tagTable(table, columnMap) {
		let changed = false;
		table.querySelectorAll("thead tr, tbody tr").forEach((tr) => {
			if (tr.classList.contains("filters") && tr.parentElement?.tagName === "THEAD") {
				const isEmpty = !tr.querySelector("input, select, textarea, button");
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
		const mainTable = view.querySelector("#model-grid table:not(.fixed)");
		if (!mainTable) return {
			mappedColumns: [],
			hasEmptyFilters: false,
			changed: false
		};
		const columnMap = buildColumnMap$1(view, mainTable);
		let changed = tagTable(mainTable, columnMap);
		const fixedTable = view.querySelector("#model-grid table.fixed");
		if (fixedTable) {
			if (tagTable(fixedTable, columnMap)) changed = true;
		}
		const headRow = mainTable.querySelector("thead tr:first-child");
		const selIdx = columnMap.indexOf("selection");
		const fioIdx = columnMap.indexOf("learner_id");
		const fioLeft = selIdx !== -1 && fioIdx !== -1 && selIdx < fioIdx && isElementVisible$2(headRow?.children[selIdx]) ? `${COLUMN_WIDTHS.selection}px` : "0px";
		if (view.style.getPropertyValue(FIO_LEFT_VAR) !== fioLeft) {
			view.style.setProperty(FIO_LEFT_VAR, fioLeft);
			changed = true;
		}
		syncContainerWidth$2(view);
		const hasEmptyFilters = !!mainTable.querySelector(`thead tr.filters.${EMPTY_FILTERS_CLASS}`);
		const rdResult = markRdFailRows(mainTable, columnMap);
		if (rdResult.changed) changed = true;
		return {
			mappedColumns: columnMap,
			hasEmptyFilters,
			rdFailCount: rdResult.failCount,
			changed
		};
	}
	function parseRdCell(rdCell) {
		const raw = (rdCell?.textContent || "").replace(/\s+/g, " ").trim();
		const isMissing = raw === "" || raw === "-" || raw === "—" || raw === "–";
		const value = isMissing ? NaN : Number(raw.replace(",", "."));
		return {
			isMissing,
			value,
			isPass: !isMissing && Number.isFinite(value) && value >= RD_PASS_THRESHOLD,
			isFail: isMissing || Number.isFinite(value) && value < RD_PASS_THRESHOLD
		};
	}
	function getAbsentZeroTargets(view) {
		const mainTable = view.querySelector("#model-grid table:not(.fixed)");
		if (!!!mainTable?.querySelector("thead [data-hero-col=\"rd\"]")) return {
			hasRdColumn: false,
			targets: []
		};
		const targets = [];
		mainTable.querySelectorAll("tbody tr").forEach((tr) => {
			const badge = tr.querySelector(".scoring_status_container");
			const hasAbsentClass = !!badge && badge.classList.contains("scoring_status_3");
			const badgeText = (badge?.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
			if (!(hasAbsentClass || badgeText === "отсутствовал")) return;
			if (!parseRdCell(tr.querySelector("td[data-hero-col=\"rd\"]")).isPass) return;
			const input = tr.querySelector("td[data-hero-col=\"mark\"] input[name=\"mark\"], td.change-status input[name=\"mark\"], input[name=\"mark\"]");
			if (!input || input.disabled || input.readOnly) return;
			if ((input.value || "").trim() !== "") return;
			targets.push({
				row: tr,
				input
			});
		});
		return {
			hasRdColumn: true,
			targets
		};
	}
	function sleep(ms) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}
	function isZeroMarkRow(tr) {
		const markCell = tr.querySelector("td[data-hero-col=\"mark\"], td.change-status");
		if (!markCell) return false;
		const input = markCell.querySelector("input[name=\"mark\"]");
		const raw = (input ? input.value : markCell.textContent || "").replace(/\s+/g, " ").trim();
		if (raw === "") return false;
		const num = Number(raw.replace(",", "."));
		return Number.isFinite(num) && num === 0;
	}
	function getZeroMarkSelectionSnapshot(view) {
		const mainTable = view.querySelector("#model-grid table:not(.fixed)");
		const allCheckboxes = [];
		const zeroMarkCheckboxes = [];
		let checkedCount = 0;
		let zeroMarkCheckedCount = 0;
		if (mainTable) mainTable.querySelectorAll("tbody tr").forEach((tr) => {
			const cb = tr.querySelector("input[type=\"checkbox\"][name=\"selection[]\"], td:first-child input[type=\"checkbox\"]");
			if (!cb) return;
			allCheckboxes.push(cb);
			if (cb.checked) checkedCount++;
			if (isZeroMarkRow(tr)) {
				zeroMarkCheckboxes.push(cb);
				if (cb.checked) zeroMarkCheckedCount++;
			}
		});
		const isOnlyZeroMarkSelected = zeroMarkCheckboxes.length > 0 && zeroMarkCheckedCount === zeroMarkCheckboxes.length && checkedCount === zeroMarkCheckboxes.length;
		return {
			allCheckboxes,
			zeroMarkCheckboxes,
			checkedCount,
			zeroMarkCheckedCount,
			isOnlyZeroMarkSelected
		};
	}
	function applyRowSelection(view, allCheckboxes, targetSet) {
		allCheckboxes.forEach((cb) => {
			cb.checked = targetSet.has(cb);
		});
		const allSelected = allCheckboxes.length > 0 && targetSet.size === allCheckboxes.length;
		view.querySelectorAll("#model-grid input.select-on-check-all").forEach((checkAll) => {
			checkAll.checked = allSelected;
		});
		const triggerInput = allCheckboxes[0];
		if (triggerInput) triggerInput.dispatchEvent(new Event("change", { bubbles: true }));
	}
	function markRdFailRows(mainTable, columnMap) {
		const hasRdColumn = columnMap.includes("rd") || !!mainTable.querySelector("thead [data-hero-col=\"rd\"]");
		let failCount = 0;
		let changed = false;
		mainTable.querySelectorAll("tbody tr").forEach((tr) => {
			const rdCell = hasRdColumn ? tr.querySelector("td[data-hero-col=\"rd\"]") : null;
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
				const nextTitle = isMissing ? "Недопуск: РД отсутствует" : "Недопуск: РД < 50";
				if (rdCell.title !== nextTitle) {
					rdCell.title = nextTitle;
					rdCell.dataset.heroRdTitle = "1";
					changed = true;
				}
			} else if (rdCell.dataset.heroRdTitle === "1") {
				rdCell.removeAttribute("title");
				delete rdCell.dataset.heroRdTitle;
				changed = true;
			}
		});
		return {
			failCount,
			changed
		};
	}
	function syncContainerWidth$2(view) {
		const container = view.querySelector(".container-table");
		if (!container) return;
		const widthPx = `${container.clientWidth}px`;
		if (container.clientWidth > 0 && view.style.getPropertyValue(CONTAINER_WIDTH_VAR) !== widthPx) view.style.setProperty(CONTAINER_WIDTH_VAR, widthPx);
	}
	function getSelectionSnapshot(view) {
		const mainTable = view.querySelector("#model-grid table:not(.fixed)");
		const allCheckboxes = [];
		const waitingCheckboxes = [];
		let checkedCount = 0;
		let waitingCheckedCount = 0;
		if (mainTable) mainTable.querySelectorAll("tbody tr").forEach((tr) => {
			const cb = tr.querySelector("input[type=\"checkbox\"][name=\"selection[]\"], td:first-child input[type=\"checkbox\"]");
			if (!cb) return;
			allCheckboxes.push(cb);
			if (cb.checked) checkedCount++;
			const hasWaitClass = !!tr.querySelector(".scoring_status_container.scoring_status_0");
			const badgeText = (tr.querySelector(".scoring_status_container")?.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
			if (hasWaitClass || badgeText === "ожидание") {
				waitingCheckboxes.push(cb);
				if (cb.checked) waitingCheckedCount++;
			}
		});
		const isOnlyWaitingSelected = waitingCheckboxes.length > 0 && waitingCheckedCount === waitingCheckboxes.length && checkedCount === waitingCheckboxes.length;
		return {
			allCheckboxes,
			waitingCheckboxes,
			checkedCount,
			waitingCheckedCount,
			isOnlyWaitingSelected
		};
	}
	function initGradebookCompact(path) {
		if (!/\/gradebook\/(\d+|view)(?:\/|$)/i.test(path)) return false;
		addStyle(buildStyles$4());
		let compact = isCompactEnabled$3();
		let lastMappedColumns = [];
		let lastHasEmptyFilters = false;
		let observer = null;
		let rafId = 0;
		let selectionListenersBound = false;
		let isFillingAbsentZero = false;
		let fillDoneTimer = 0;
		let fillDoneCount = 0;
		function updateToggleButton(btn) {
			btn.classList.toggle("is-active", compact);
			btn.setAttribute("aria-pressed", String(compact));
			btn.textContent = compact ? "Компактный вид: ВКЛ" : "Компактный вид: ВЫКЛ";
			btn.title = compact ? "Переключить на стандартную ширину столбцов" : "Включить компактную ширину столбцов";
		}
		function updateWaitingButton(view) {
			const btn = document.getElementById(WAIT_BTN_ID);
			if (!btn) return;
			const { waitingCheckboxes, isOnlyWaitingSelected } = getSelectionSnapshot(view);
			const waitingCount = waitingCheckboxes.length;
			btn.disabled = waitingCount === 0;
			btn.classList.toggle("is-active", isOnlyWaitingSelected);
			btn.setAttribute("aria-pressed", String(isOnlyWaitingSelected));
			btn.textContent = isOnlyWaitingSelected ? "Снять выбор" : "Выбрать";
			if (waitingCount === 0) btn.title = "Нет строк со статусом «Ожидание»";
			else if (isOnlyWaitingSelected) btn.title = "Снять выделение со всех строк";
			else btn.title = `Выбрать все строки со статусом «Ожидание» (${waitingCount})`;
		}
		function toggleSelectWaiting(view) {
			const snapshot = getSelectionSnapshot(view);
			if (snapshot.waitingCheckboxes.length === 0) return;
			const targetSet = snapshot.isOnlyWaitingSelected ? new Set() : new Set(snapshot.waitingCheckboxes);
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
			btn.classList.toggle("is-active", isOnlyZeroMarkSelected);
			btn.setAttribute("aria-pressed", String(isOnlyZeroMarkSelected));
			if (isOnlyZeroMarkSelected) {
				btn.textContent = "Снять выбор (0)";
				btn.title = "Снять выделение со всех строк";
			} else if (count > 0) {
				btn.textContent = `Выбрать с 0 (${count})`;
				btn.title = `Выбрать все строки с оценкой 0 (${count})`;
			} else {
				btn.textContent = "Выбрать с 0";
				btn.title = "Нет строк с оценкой 0";
			}
		}
		function toggleSelectZeroMark(view) {
			const snapshot = getZeroMarkSelectionSnapshot(view);
			if (snapshot.zeroMarkCheckboxes.length === 0) return;
			const targetSet = snapshot.isOnlyZeroMarkSelected ? new Set() : new Set(snapshot.zeroMarkCheckboxes);
			applyRowSelection(view, snapshot.allCheckboxes, targetSet);
			updateWaitingButton(view);
			updateZeroMarkButton(view);
		}
		function ensureZeroMarkButton(view) {
			const mainTable = view.querySelector("#model-grid table:not(.fixed)");
			const hasMarkColumn = !!mainTable?.querySelector("thead [data-hero-col=\"mark\"], tbody td.change-status, tbody input[name=\"mark\"]");
			const hasCheckboxes = !!mainTable?.querySelector("tbody input[type=\"checkbox\"][name=\"selection[]\"], tbody td:first-child input[type=\"checkbox\"]");
			let btn = document.getElementById(ZERO_MARK_BTN_ID);
			if (!hasMarkColumn || !hasCheckboxes) {
				if (btn) {
					const wrap = btn.closest(`.${ZERO_MARK_WRAP_CLASS}`);
					if (wrap) wrap.remove();
					else btn.remove();
				}
				return;
			}
			const statsRow = view.querySelector(".count-learner-info");
			const navGroup = view.querySelector(".nav-btn-group");
			if (!btn) {
				btn = document.createElement("button");
				btn.id = ZERO_MARK_BTN_ID;
				btn.type = "button";
				btn.addEventListener("click", () => {
					toggleSelectZeroMark(view);
				});
			}
			if (statsRow) {
				let wrap = statsRow.querySelector(`.${ZERO_MARK_WRAP_CLASS}`);
				if (!wrap) {
					wrap = document.createElement("div");
					wrap.className = ZERO_MARK_WRAP_CLASS;
					statsRow.appendChild(wrap);
				}
				if (btn.parentElement !== wrap) wrap.appendChild(btn);
			} else if (navGroup && btn.parentElement !== navGroup) navGroup.appendChild(btn);
			updateZeroMarkButton(view);
		}
		function ensureWaitingButton(view) {
			const waitStat = view.querySelector(".count-learner-info i.statusCount[data-id=\"0\"]");
			const statsRow = view.querySelector(".count-learner-info");
			const navGroup = view.querySelector(".nav-btn-group");
			let btn = document.getElementById(WAIT_BTN_ID);
			if (!btn) {
				btn = document.createElement("button");
				btn.id = WAIT_BTN_ID;
				btn.type = "button";
				btn.addEventListener("click", () => {
					toggleSelectWaiting(view);
				});
			}
			if (waitStat && waitStat.parentElement) {
				waitStat.parentElement.classList.add(WAIT_WRAP_CLASS);
				if (btn.parentElement !== waitStat.parentElement) waitStat.insertAdjacentElement("afterend", btn);
			} else if (statsRow) {
				if (btn.parentElement !== statsRow) statsRow.appendChild(btn);
			} else if (navGroup && btn.parentElement !== navGroup) navGroup.appendChild(btn);
			updateWaitingButton(view);
		}
		function updateAbsentZeroButton(view) {
			const btn = document.getElementById(ABSENT_ZERO_BTN_ID);
			if (!btn) return;
			if (isFillingAbsentZero) return;
			if (fillDoneTimer) {
				btn.disabled = true;
				btn.classList.add("is-done");
				btn.textContent = `Готово: ${fillDoneCount}`;
				btn.title = `Проставлен 0 для ${fillDoneCount} отсутствующих студентов`;
				return;
			}
			const { targets } = getAbsentZeroTargets(view);
			const count = targets.length;
			btn.disabled = count === 0;
			btn.classList.remove("is-done");
			btn.textContent = count > 0 ? `Поставить 0 (${count})` : "Поставить 0";
			btn.title = count > 0 ? `Проставить оценку 0 для отсутствующих с РД ≥ 50 и пустой ячейкой (${count})` : "Нет отсутствующих с РД ≥ 50 и пустой оценкой";
		}
		async function runFillAbsentZero(view) {
			if (isFillingAbsentZero) return;
			const { hasRdColumn, targets } = getAbsentZeroTargets(view);
			if (!hasRdColumn || targets.length === 0) return;
			if (!window.confirm(`Проставить оценку 0 для ${targets.length} отсутствующих студентов с РД ≥ 50 и пустой ячейкой оценки?`)) return;
			const btn = document.getElementById(ABSENT_ZERO_BTN_ID);
			clearTimeout(fillDoneTimer);
			fillDoneTimer = 0;
			isFillingAbsentZero = true;
			if (btn) {
				btn.disabled = true;
				btn.classList.remove("is-done");
			}
			let filled = 0;
			try {
				for (let i = 0; i < targets.length; i++) {
					const { input } = targets[i];
					if (!input.isConnected || input.disabled || input.readOnly) continue;
					if ((input.value || "").trim() !== "") continue;
					if (btn) btn.textContent = `Заполняю ${i + 1}/${targets.length}...`;
					input.value = "0";
					input.dispatchEvent(new Event("input", { bubbles: true }));
					input.dispatchEvent(new Event("change", { bubbles: true }));
					input.classList.add(MARK_FILLED_CLASS);
					setTimeout(() => {
						input.classList.remove(MARK_FILLED_CLASS);
					}, FILL_HIGHLIGHT_MS);
					filled++;
					if (i < targets.length - 1) await sleep(FILL_STEP_DELAY_MS);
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
			const absentStat = view.querySelector(".count-learner-info i.statusCount[data-id=\"3\"]");
			const statsRow = view.querySelector(".count-learner-info");
			const navGroup = view.querySelector(".nav-btn-group");
			if (!btn) {
				btn = document.createElement("button");
				btn.id = ABSENT_ZERO_BTN_ID;
				btn.type = "button";
				btn.addEventListener("click", () => {
					runFillAbsentZero(view);
				});
			}
			if (absentStat && absentStat.parentElement) {
				absentStat.parentElement.classList.add(WAIT_WRAP_CLASS);
				if (btn.parentElement !== absentStat.parentElement) absentStat.insertAdjacentElement("afterend", btn);
			} else if (statsRow) {
				if (btn.parentElement !== statsRow) statsRow.appendChild(btn);
			} else if (navGroup && btn.parentElement !== navGroup) navGroup.appendChild(btn);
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
			view.addEventListener("input", (event) => {
				const target = event.target;
				if (target instanceof HTMLInputElement && target.matches("input[name=\"mark\"]")) scheduleMarkUpdate();
			});
			view.addEventListener("change", (event) => {
				const target = event.target;
				if (!(target instanceof HTMLInputElement)) return;
				if (target.matches("input[name=\"selection[]\"]") || target.matches("input.select-on-check-all")) scheduleSelectionUpdate();
				if (target.matches("input[name=\"mark\"]")) scheduleMarkUpdate();
			});
			view.addEventListener("click", (event) => {
				const target = event.target;
				if (target instanceof Element && target.closest("#showRow .icon-wrapper, input.select-on-check-all")) scheduleSelectionUpdate();
			});
		}
		function applyMode(view) {
			view.classList.toggle(COMPACT_CLASS$3, compact);
			const btn = document.getElementById(BTN_ID$3);
			if (btn) updateToggleButton(btn);
		}
		function ensureToggleButton(view) {
			const navGroup = view.querySelector(".nav-btn-group");
			if (!navGroup) return;
			navGroup.classList.add(TOOLBAR_CLASS$1);
			let btn = document.getElementById(BTN_ID$3);
			if (btn) {
				updateToggleButton(btn);
				return;
			}
			btn = document.createElement("button");
			btn.id = BTN_ID$3;
			btn.type = "button";
			updateToggleButton(btn);
			btn.addEventListener("click", () => {
				compact = !compact;
				saveCompactEnabled$3(compact);
				applyMode(view);
				tagColumns(view);
				dispatchResizeSync$2();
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
			if (changed || forceSync) dispatchResizeSync$2();
		}
		function scheduleRefresh(view) {
			if (rafId) return;
			rafId = requestAnimationFrame(() => {
				rafId = 0;
				refresh(view, false);
			});
		}
		waitForElement(".gradebook-view #model-grid table", () => {
			const view = document.querySelector(".gradebook-view");
			if (!view) return;
			bindSelectionListeners(view);
			refresh(view, true);
			window.addEventListener("resize", () => {
				syncContainerWidth$2(view);
			});
			if (observer) observer.disconnect();
			observer = new MutationObserver(() => {
				scheduleRefresh(view);
			});
			observer.observe(view, {
				childList: true,
				subtree: true
			});
		});
		registerDebugState("gradebook", () => {
			const view = document.querySelector(".gradebook-view");
			const container = document.querySelector(".gradebook-view .container-table");
			const mainTable = document.querySelector(".gradebook-view #model-grid table:not(.fixed)");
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
				tableRectWidth: mainTable ? Math.round(mainTable.getBoundingClientRect().width) : null
			};
		});
		return true;
	}
	var STORAGE_KEY$2 = "hero-study-iup-compact";
	var COMPACT_CLASS$2 = "hero-iup-compact";
	var TOOLBAR_CLASS = "hero-iup-toolbar";
	var BTN_ID$2 = "hero-iup-compact-toggle";
	var TOGGLE_ALL_BTN_ID$1 = "hero-iup-toggle-all-extra";
	var MAIN_HEADER_CLASS$1 = "hero-iup-main-header";
	var EXTRA_TOOLBAR_CLASS$1 = "hero-iup-extra-toolbar";
	var EXTRA_GRID_CLASS$1 = "hero-iup-extra-grid";
	var ACC_HEADER_CLASS = "hero-iup-acc-header";
	var ACC_COUNT_CLASS = "hero-iup-acc-count";
	var HSCROLL_CLASS$1 = "hero-iup-has-hscroll";
	var HALF_ROWS_VAR$2 = "--hero-iup-half-rows";
	var CONTAINER_W_VAR$1 = "--hero-iup-container-w";
	var ID_LEFT_VAR = "--hero-iup-id-left";
	var NAME_LEFT_VAR = "--hero-iup-name-left";
	var IUP_PATH_RE = /\/individual-education-plan\/(?:view(?:-[a-z-]+)?|\d+)(?:\/|$)/i;
	var EXTRA_SECTION_CLASSES = [
		"subjectModule",
		"practice",
		"research_work",
		"dimploma_work",
		"complex_exam",
		"transfer",
		"transferWep"
	];
	var SUBJECT_COLUMN_SPECS = {
		selection: {
			w: 36,
			fixed: true
		},
		id: {
			w: 56,
			fixed: true
		},
		subject_id: {
			w: 72,
			fixed: true
		},
		name: {
			w: 196,
			fixed: false
		},
		original_wep_subject: {
			w: 190,
			fixed: false
		},
		code: {
			w: 74,
			fixed: true
		},
		load: {
			w: 92,
			fixed: true
		},
		rating_passed: {
			w: 124,
			fixed: false
		},
		is_learning_continued: {
			w: 94,
			fixed: true
		},
		language_department_id: {
			w: 102,
			fixed: true
		},
		subject_module_id: {
			w: 136,
			fixed: false
		},
		lecture: {
			w: 248,
			fixed: false
		},
		stream: {
			w: 230,
			fixed: false
		},
		hideTranscript: {
			w: 92,
			fixed: true
		},
		lecture_count: {
			w: 86,
			fixed: true
		},
		practice_count: {
			w: 86,
			fixed: true
		},
		laboratory_count: {
			w: 100,
			fixed: true
		}
	};
	var EXTRA_COMMON_WIDTHS = {
		selection: {
			w: 38,
			fixed: true
		},
		id: {
			w: 66,
			fixed: true
		},
		name: {
			w: 220,
			fixed: false
		},
		rating: {
			w: 96,
			fixed: true
		},
		rating_passed: {
			w: 130,
			fixed: false
		},
		learner_id: {
			w: 200,
			fixed: false
		},
		employee_id: {
			w: 210,
			fixed: false
		},
		status: {
			w: 120,
			fixed: true
		},
		semester_id: {
			w: 120,
			fixed: true
		},
		subject_id: {
			w: 200,
			fixed: false
		},
		approve_status: {
			w: 112,
			fixed: true
		},
		code: {
			w: 90,
			fixed: true
		}
	};
	var EXTRA_SECTION_WIDTHS = {
		subjectModule: {
			join_rd: {
				w: 105,
				fixed: true
			},
			join_intermediate_control: {
				w: 135,
				fixed: true
			},
			count_intermediate_control: {
				w: 120,
				fixed: true
			},
			type_intermediate_control: {
				w: 135,
				fixed: false
			},
			join_control: {
				w: 125,
				fixed: true
			},
			count_control: {
				w: 115,
				fixed: true
			},
			type_control: {
				w: 130,
				fixed: false
			}
		},
		practice: {
			practice_id: {
				w: 200,
				fixed: false
			},
			companies_id: {
				w: 190,
				fixed: false
			},
			university_document_id: {
				w: 220,
				fixed: false
			}
		},
		research_work: {
			research_work_theme_id: {
				w: 240,
				fixed: false
			},
			project_id: {
				w: 180,
				fixed: false
			}
		},
		dimploma_work: {
			diploma_theme_id: {
				w: 240,
				fixed: false
			},
			decree_number: {
				w: 105,
				fixed: true
			},
			decree_date: {
				w: 105,
				fixed: true
			},
			decree_id: {
				w: 130,
				fixed: false
			}
		},
		complex_exam: {
			complex_exam_id: {
				w: 260,
				fixed: false
			},
			number: {
				w: 110,
				fixed: true
			},
			date: {
				w: 110,
				fixed: true
			}
		},
		transfer: {
			ects: {
				w: 72,
				fixed: true
			},
			credit_count: {
				w: 86,
				fixed: true
			}
		},
		transferWep: { new_subject_id: {
			w: 260,
			fixed: false
		} }
	};
	function buildWidthRule$1(scope, col, spec) {
		const px = `${spec.w}px`;
		return `
${scope} [data-hero-col="${col}"] {
    width: ${px} !important;
    min-width: ${px} !important;${spec.fixed ? `\n    max-width: ${px} !important;` : ""}
}`;
	}
	function buildColumnWidthRules$1() {
		const root = `.individual-education-plan-view.${COMPACT_CLASS$2}`;
		const subjectScope = `${root} .subject-index .container-table table`;
		const rules = Object.entries(SUBJECT_COLUMN_SPECS).map(([col, spec]) => buildWidthRule$1(subjectScope, col, spec));
		rules.push(`
${subjectScope} [data-hero-col="other"] {
    width: 120px !important;
    min-width: 80px !important;
}`);
		const extraScope = `${root} .${EXTRA_GRID_CLASS$1} .container-table table`;
		Object.entries(EXTRA_COMMON_WIDTHS).forEach(([col, spec]) => {
			rules.push(buildWidthRule$1(extraScope, col, spec));
		});
		Object.entries(EXTRA_SECTION_WIDTHS).forEach(([secClass, colMap]) => {
			const secScope = `${root} .${secClass} .container-table table`;
			Object.entries(colMap).forEach(([col, spec]) => {
				rules.push(buildWidthRule$1(secScope, col, spec));
			});
		});
		rules.push(`
${extraScope} [data-hero-col="other"] {
    width: 120px !important;
    min-width: 80px !important;
}`);
		return rules.join("\n");
	}
	function buildStyles$3() {
		const root = `.individual-education-plan-view.${COMPACT_CLASS$2}`;
		const table = `${root} .container-table table`;
		const mainTable = `${root} .container-table table:not(.fixed)`;
		const subjTable = `${root} .subject-index .container-table table`;
		const subjScrollTable = `${root} .subject-index .container-table.${HSCROLL_CLASS$1} table`;
		return `
/* Кнопка переключения компактного вида (видна в обоих режимах) */
.individual-education-plan-view .content-page-navigations .nav-btn-group.${TOOLBAR_CLASS} {
    display: flex !important;
    align-items: center !important;
    gap: 12px !important;
    flex-wrap: wrap !important;
}

#${BTN_ID$2} {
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

#${BTN_ID$2}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

#${BTN_ID$2}.is-active {
    background: #2d67c4;
    border-color: #2d67c4;
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(45, 103, 196, 0.25);
}

#${BTN_ID$2}.is-active:hover {
    background: #2355a6;
    border-color: #2355a6;
    color: #ffffff;
}

#${BTN_ID$2}::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #9aa5b5;
    flex-shrink: 0;
}

#${BTN_ID$2}.is-active::before {
    background: #9effb8;
}

/* Вспомогательные заголовки и обёртки скрыты при выключенном компактном режиме */
.individual-education-plan-view:not(.${COMPACT_CLASS$2}) .${MAIN_HEADER_CLASS$1},
.individual-education-plan-view:not(.${COMPACT_CLASS$2}) .${EXTRA_TOOLBAR_CLASS$1},
.individual-education-plan-view:not(.${COMPACT_CLASS$2}) .${ACC_HEADER_CLASS} {
    display: none !important;
}

.individual-education-plan-view:not(.${COMPACT_CLASS$2}) .${EXTRA_GRID_CLASS$1} {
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
    grid-template-rows: repeat(var(${HALF_ROWS_VAR$2}, 9), auto) !important;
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
${root} .${MAIN_HEADER_CLASS$1} {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 4px 0 6px;
    padding: 0 2px;
}

${root} .${MAIN_HEADER_CLASS$1} .hero-iup-main-title {
    font-size: 16px;
    font-weight: 700;
    color: #191d22;
    line-height: 1.25;
}

${root} .${MAIN_HEADER_CLASS$1} .${ACC_COUNT_CLASS} {
    font-size: 11.5px;
}

${root} .subject-index .gridView,
${root} .${EXTRA_GRID_CLASS$1} .gridView {
    margin: 4px 0 6px !important;
    padding: 2px 0 !important;
    min-height: 0 !important;
}

${root} .subject-index .gridView--info,
${root} .${EXTRA_GRID_CLASS$1} .gridView--info {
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
    max-width: var(${CONTAINER_W_VAR$1}, 100%) !important;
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
${buildColumnWidthRules$1()}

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
${root} .${EXTRA_TOOLBAR_CLASS$1} {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin: 16px 0 8px;
    padding: 0 2px;
}

${root} .${EXTRA_TOOLBAR_CLASS$1} .hero-iup-extra-meta {
    display: inline-flex;
    align-items: center;
    gap: 10px;
}

${root} .${EXTRA_TOOLBAR_CLASS$1} .hero-iup-extra-title {
    font-size: 14px;
    font-weight: 700;
    color: #191d22;
}

${root} .${EXTRA_TOOLBAR_CLASS$1} .hero-iup-extra-summary {
    font-size: 12px;
    color: #576478;
}

#${TOGGLE_ALL_BTN_ID$1} {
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

#${TOGGLE_ALL_BTN_ID$1}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

${root} .${EXTRA_GRID_CLASS$1} {
    display: grid !important;
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
    gap: 8px 12px !important;
    align-items: start !important;
    margin-bottom: 16px !important;
}

@media (max-width: 960px) {
    ${root} .${EXTRA_GRID_CLASS$1} {
        grid-template-columns: 1fr !important;
    }
}

${root} .${EXTRA_GRID_CLASS$1} > div {
    margin: 0 !important;
    min-width: 0 !important;
    border: 1px solid #d3dbe8;
    border-radius: 8px;
    background: #ffffff;
    overflow: hidden;
}

${root} .${EXTRA_GRID_CLASS$1} > div > h1,
${root} .${EXTRA_GRID_CLASS$1} > div > .content-page-navigations h1 {
    display: none !important;
}

${root} .${EXTRA_GRID_CLASS$1} > div > .content-page-navigations:has(.nav-btn-group:empty) {
    display: none !important;
}

${root} .${EXTRA_GRID_CLASS$1} > div[data-hero-expanded="1"] {
    grid-column: 1 / -1 !important;
}

${root} .${EXTRA_GRID_CLASS$1} > div[data-hero-expanded="0"] > :not(.${ACC_HEADER_CLASS}) {
    display: none !important;
}

${root} .${EXTRA_GRID_CLASS$1} > div[data-hero-expanded="1"] > :not(.${ACC_HEADER_CLASS}) {
    padding-left: 10px !important;
    padding-right: 10px !important;
}

${root} .${EXTRA_GRID_CLASS$1} > div[data-hero-expanded="1"] > :last-child {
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

${root} .${EXTRA_GRID_CLASS$1} > div[data-hero-expanded="1"] > .${ACC_HEADER_CLASS} {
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

${root} .${EXTRA_GRID_CLASS$1} > div[data-hero-expanded="1"] .hero-iup-acc-chevron {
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

${root} .${EXTRA_GRID_CLASS$1} .no-information-table-grid {
    padding: 8px 12px !important;
    font-size: 12px !important;
    color: #64748b !important;
}
`;
	}
	function isCompactEnabled$2() {
		try {
			return localStorage.getItem(STORAGE_KEY$2) !== "0";
		} catch (_) {
			return true;
		}
	}
	function saveCompactEnabled$2(enabled) {
		try {
			localStorage.setItem(STORAGE_KEY$2, enabled ? "1" : "0");
		} catch (_) {}
	}
	function dispatchResizeSync$1() {
		window.dispatchEvent(new Event("resize"));
		requestAnimationFrame(() => {
			window.dispatchEvent(new Event("resize"));
		});
	}
	function isElementVisible$1(el) {
		if (!el) return false;
		return el.style.display !== "none" && getComputedStyle(el).display !== "none";
	}
	function getSectionCount(section) {
		const infoCountEl = section.querySelector(".gridView--info i");
		if (infoCountEl) {
			const parsed = parseInt((infoCountEl.textContent || "").replace(/\D+/g, ""), 10);
			if (Number.isFinite(parsed)) return parsed;
		}
		const rows = section.querySelectorAll(".container-table table:not(.fixed) tbody tr");
		let count = 0;
		rows.forEach((tr) => {
			if (!tr.querySelector(".no-information-table-grid")) count++;
		});
		return count;
	}
	function enhanceDetailCard$1(view) {
		const tbody = view.querySelector(".viewTableWrapper > table.detail-view > tbody");
		if (!tbody) return {
			rowsCount: 0,
			halfRows: 0
		};
		const rows = Array.from(tbody.querySelectorAll(":scope > tr"));
		const half = Math.ceil(rows.length / 2);
		if (tbody.style.getPropertyValue(HALF_ROWS_VAR$2) !== String(half)) tbody.style.setProperty(HALF_ROWS_VAR$2, String(half));
		rows.forEach((tr, idx) => {
			const col = idx < half ? "left" : "right";
			if (tr.dataset.heroIupCol !== col) tr.dataset.heroIupCol = col;
			if (idx === 0 || idx === half) {
				if (tr.dataset.heroIupFirst !== "1") tr.dataset.heroIupFirst = "1";
			} else if (tr.dataset.heroIupFirst) delete tr.dataset.heroIupFirst;
			if (idx === half - 1 || idx === rows.length - 1) {
				if (tr.dataset.heroIupLast !== "1") tr.dataset.heroIupLast = "1";
			} else if (tr.dataset.heroIupLast) delete tr.dataset.heroIupLast;
			const th = tr.querySelector(":scope > th");
			const td = tr.querySelector(":scope > td");
			if (!th || !td) return;
			const label = (th.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
			const rawText = (td.textContent || "").replace(/\s+/g, " ").trim();
			const lowerText = rawText.toLowerCase();
			if (label === "статус") {
				td.classList.add("hero-iup-cell-status");
				if (!td.querySelector(".hero-iup-status-badge") && !td.querySelector("a, input, button")) {
					const badge = document.createElement("span");
					badge.className = `hero-iup-status-badge ${lowerText.includes("актив") || lowerText === "active" ? "is-active" : "is-muted"}`;
					badge.textContent = rawText;
					td.textContent = "";
					td.appendChild(badge);
				}
			} else if (label.includes("подпись")) {
				td.classList.add("hero-iup-cell-sign");
				const isNo = lowerText === "нет" || lowerText === "жоқ" || lowerText === "no" || lowerText === "" || lowerText === "-";
				td.classList.toggle("hero-iup-sign-no", isNo);
				td.classList.toggle("hero-iup-sign-yes", !isNo);
			} else if (label.includes("количество кредитов") || label === "кредиты") td.classList.add("hero-iup-cell-credits");
		});
		return {
			rowsCount: rows.length,
			halfRows: half
		};
	}
	function buildSectionColumnMap(section, mainTable, knownKeys) {
		const dropMap = new Map();
		section.querySelectorAll(".invoDrop input[column]").forEach((input) => {
			const idx = Number(input.value);
			const col = input.getAttribute("column")?.trim();
			if (Number.isInteger(idx) && idx >= 0 && col) dropMap.set(idx, col);
		});
		const headRow = mainTable.querySelector("thead tr:first-child");
		if (!headRow) return [];
		const ths = Array.from(headRow.children);
		const sampleRow = mainTable.querySelector("tbody tr");
		const sampleTds = sampleRow ? Array.from(sampleRow.children) : [];
		return ths.map((th, i) => {
			if (dropMap.has(i)) {
				const key = dropMap.get(i);
				return knownKeys.has(key) ? key : "other";
			}
			const sampleTd = sampleTds[i];
			if (th.querySelector("input[name=\"selection_all\"], input[type=\"checkbox\"].select-on-check-all") || sampleTd?.querySelector("input[name=\"selection[]\"], input[type=\"checkbox\"]")) return "selection";
			const sortAttr = th.querySelector("a[data-sort]")?.getAttribute("data-sort")?.trim();
			if (sortAttr && knownKeys.has(sortAttr)) return sortAttr;
			if ((th.textContent || "").replace(/\s+/g, " ").trim().toLowerCase() === "id" && knownKeys.has("id")) return "id";
			return "other";
		});
	}
	function tagTableColumns(table, columnMap, markZeros) {
		let changed = false;
		table.querySelectorAll("thead tr, tbody tr").forEach((tr) => {
			const children = Array.from(tr.children);
			if (children.length === 1 && children[0].classList.contains("no-information-table-grid")) return;
			children.forEach((cell, i) => {
				const colKey = columnMap[i];
				if (!colKey) return;
				if (cell.dataset.heroCol !== colKey) {
					cell.dataset.heroCol = colKey;
					changed = true;
				}
				if (markZeros && tr.parentElement?.tagName === "TBODY" && (colKey === "lecture_count" || colKey === "practice_count" || colKey === "laboratory_count")) {
					if ((cell.textContent || "").trim() === "0") {
						if (cell.dataset.heroZero !== "1") {
							cell.dataset.heroZero = "1";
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
	function syncContainerWidth$1(container) {
		if (!container) return;
		const widthPx = `${container.clientWidth}px`;
		if (container.clientWidth > 0 && container.style.getPropertyValue(CONTAINER_W_VAR$1) !== widthPx) container.style.setProperty(CONTAINER_W_VAR$1, widthPx);
	}
	function syncSubjectStickyOffsets(subjSection, columnMap) {
		const container = subjSection.querySelector(".container-table");
		const mainTable = subjSection.querySelector(".container-table table:not(.fixed)");
		if (!container || !mainTable) return false;
		let changed = false;
		const hasHScroll = container.clientWidth > 0 && container.scrollWidth > container.clientWidth + 2;
		if (hasHScroll !== container.classList.contains(HSCROLL_CLASS$1)) {
			container.classList.toggle(HSCROLL_CLASS$1, hasHScroll);
			changed = true;
		}
		const headRow = mainTable.querySelector("thead tr:first-child");
		const selIdx = columnMap.indexOf("selection");
		const idIdx = columnMap.indexOf("id");
		const nameIdx = columnMap.indexOf("name");
		const selVisible = selIdx !== -1 && isElementVisible$1(headRow?.children[selIdx]);
		const idVisible = idIdx !== -1 && isElementVisible$1(headRow?.children[idIdx]);
		let left = 0;
		if (selVisible && (nameIdx === -1 || selIdx < nameIdx)) left += SUBJECT_COLUMN_SPECS.selection.w;
		const idLeftPx = `${left}px`;
		if (subjSection.style.getPropertyValue(ID_LEFT_VAR) !== idLeftPx) {
			subjSection.style.setProperty(ID_LEFT_VAR, idLeftPx);
			changed = true;
		}
		if (idVisible && (nameIdx === -1 || idIdx < nameIdx)) left += SUBJECT_COLUMN_SPECS.id.w;
		const nameLeftPx = `${left}px`;
		if (subjSection.style.getPropertyValue(NAME_LEFT_VAR) !== nameLeftPx) {
			subjSection.style.setProperty(NAME_LEFT_VAR, nameLeftPx);
			changed = true;
		}
		return changed;
	}
	function ensureSubjectHeader(subjSection) {
		const count = getSectionCount(subjSection);
		let header = subjSection.querySelector(`:scope > .${MAIN_HEADER_CLASS$1}`);
		if (!header) {
			header = document.createElement("div");
			header.className = MAIN_HEADER_CLASS$1;
			const title = document.createElement("span");
			title.className = "hero-iup-main-title";
			title.textContent = "Дисциплины";
			const badge = document.createElement("span");
			badge.className = ACC_COUNT_CLASS;
			header.appendChild(title);
			header.appendChild(badge);
			subjSection.prepend(header);
		}
		const badge = header.querySelector(`.${ACC_COUNT_CLASS}`);
		if (badge) {
			const nextText = String(count);
			if (badge.textContent !== nextText) badge.textContent = nextText;
			badge.classList.toggle("is-filled", count > 0);
			badge.classList.toggle("is-empty", count === 0);
		}
	}
	var SUBJECT_KNOWN_KEYS = new Set(Object.keys(SUBJECT_COLUMN_SPECS));
	function enhanceSubjectTable(view) {
		const subjSection = view.querySelector(".subject-index");
		if (!subjSection) return false;
		ensureSubjectHeader(subjSection);
		const container = subjSection.querySelector(".container-table");
		const mainTable = subjSection.querySelector(".container-table table:not(.fixed)");
		if (!mainTable) return false;
		const columnMap = buildSectionColumnMap(subjSection, mainTable, SUBJECT_KNOWN_KEYS);
		let changed = tagTableColumns(mainTable, columnMap, true);
		const fixedTable = subjSection.querySelector(".container-table table.fixed");
		if (fixedTable && tagTableColumns(fixedTable, columnMap, false)) changed = true;
		syncContainerWidth$1(container);
		if (syncSubjectStickyOffsets(subjSection, columnMap)) changed = true;
		return changed;
	}
	function getExtraKnownKeys(secClass) {
		const keys = new Set(Object.keys(EXTRA_COMMON_WIDTHS));
		const extra = EXTRA_SECTION_WIDTHS[secClass];
		if (extra) Object.keys(extra).forEach((k) => keys.add(k));
		return keys;
	}
	function updateExtraToolbar$1(view, sections) {
		const filledCount = sections.filter((s) => getSectionCount(s.el) > 0).length;
		const summaryEl = view.querySelector(`.${EXTRA_TOOLBAR_CLASS$1} .hero-iup-extra-summary`);
		if (summaryEl) {
			const nextSummary = `Заполнено: ${filledCount} из ${sections.length}`;
			if (summaryEl.textContent !== nextSummary) summaryEl.textContent = nextSummary;
		}
		const btn = document.getElementById(TOGGLE_ALL_BTN_ID$1);
		if (btn) {
			const hasCollapsed = sections.some((s) => s.el.dataset.heroExpanded !== "1");
			btn.textContent = hasCollapsed ? "Развернуть все" : "Свернуть пустые";
			btn.dataset.heroMode = hasCollapsed ? "expand" : "collapse";
		}
	}
	function syncAllContainers$1(view) {
		view.querySelectorAll(".container-table").forEach((container) => {
			syncContainerWidth$1(container);
		});
		const subjSection = view.querySelector(".subject-index");
		if (subjSection) {
			const mainTable = subjSection.querySelector(".container-table table:not(.fixed)");
			if (mainTable) syncSubjectStickyOffsets(subjSection, buildSectionColumnMap(subjSection, mainTable, SUBJECT_KNOWN_KEYS));
		}
	}
	function enhanceExtraSections$1(view) {
		let grid = view.querySelector(`:scope > .${EXTRA_GRID_CLASS$1}`);
		const foundSections = [];
		if (!grid) {
			const matched = EXTRA_SECTION_CLASSES.map((cls) => ({
				cls,
				el: view.querySelector(`:scope > .${cls}`)
			})).filter((item) => item.el);
			if (matched.length === 0) return {
				sections: [],
				changed: false
			};
			const toolbar = document.createElement("div");
			toolbar.className = EXTRA_TOOLBAR_CLASS$1;
			toolbar.innerHTML = `
            <div class="hero-iup-extra-meta">
                <span class="hero-iup-extra-title">Дополнительные разделы</span>
                <span class="hero-iup-extra-summary"></span>
            </div>
            <button type="button" id="${TOGGLE_ALL_BTN_ID$1}">Развернуть все</button>
        `;
			grid = document.createElement("div");
			grid.className = EXTRA_GRID_CLASS$1;
			const firstEl = matched[0].el;
			view.insertBefore(toolbar, firstEl);
			view.insertBefore(grid, firstEl);
			matched.forEach(({ el }) => {
				grid.appendChild(el);
			});
		}
		EXTRA_SECTION_CLASSES.forEach((cls) => {
			const el = grid.querySelector(`:scope > .${cls}`);
			if (el) foundSections.push({
				cls,
				el
			});
		});
		let changed = false;
		foundSections.forEach(({ cls, el }) => {
			const count = getSectionCount(el);
			const titleText = (el.querySelector(".content-page-navigations h1, :scope > h1, h1")?.textContent || cls).replace(/\s+/g, " ").trim();
			let accHeader = el.querySelector(`:scope > .${ACC_HEADER_CLASS}`);
			if (!accHeader) {
				accHeader = document.createElement("button");
				accHeader.type = "button";
				accHeader.className = ACC_HEADER_CLASS;
				const chevron = document.createElement("span");
				chevron.className = "hero-iup-acc-chevron";
				chevron.setAttribute("aria-hidden", "true");
				chevron.textContent = "▸";
				const titleSpan = document.createElement("span");
				titleSpan.className = "hero-iup-acc-title";
				titleSpan.textContent = titleText;
				const countSpan = document.createElement("span");
				countSpan.className = ACC_COUNT_CLASS;
				accHeader.appendChild(chevron);
				accHeader.appendChild(titleSpan);
				accHeader.appendChild(countSpan);
				accHeader.addEventListener("click", () => {
					const nextExpanded = el.dataset.heroExpanded === "1" ? "0" : "1";
					el.dataset.heroExpanded = nextExpanded;
					el.dataset.heroUserToggled = "1";
					accHeader.setAttribute("aria-expanded", String(nextExpanded === "1"));
					updateExtraToolbar$1(view, foundSections);
					requestAnimationFrame(() => {
						syncAllContainers$1(view);
						dispatchResizeSync$1();
					});
				});
				el.prepend(accHeader);
				changed = true;
			}
			const countSpan = accHeader.querySelector(`.${ACC_COUNT_CLASS}`);
			if (countSpan) {
				const nextText = String(count);
				if (countSpan.textContent !== nextText) countSpan.textContent = nextText;
				countSpan.classList.toggle("is-filled", count > 0);
				countSpan.classList.toggle("is-empty", count === 0);
			}
			if (el.dataset.heroUserToggled !== "1") {
				const autoExpanded = count > 0 ? "1" : "0";
				if (el.dataset.heroExpanded !== autoExpanded) {
					el.dataset.heroExpanded = autoExpanded;
					changed = true;
				}
			}
			accHeader.setAttribute("aria-expanded", String(el.dataset.heroExpanded === "1"));
			const mainTable = el.querySelector(".container-table table:not(.fixed)");
			if (mainTable) {
				const columnMap = buildSectionColumnMap(el, mainTable, getExtraKnownKeys(cls));
				if (tagTableColumns(mainTable, columnMap, false)) changed = true;
				const fixedTable = el.querySelector(".container-table table.fixed");
				if (fixedTable && tagTableColumns(fixedTable, columnMap, false)) changed = true;
				syncContainerWidth$1(el.querySelector(".container-table"));
			}
		});
		const toggleAllBtn = document.getElementById(TOGGLE_ALL_BTN_ID$1);
		if (toggleAllBtn && !toggleAllBtn.dataset.heroBound) {
			toggleAllBtn.dataset.heroBound = "1";
			toggleAllBtn.addEventListener("click", () => {
				const expand = toggleAllBtn.dataset.heroMode !== "collapse";
				foundSections.forEach(({ el }) => {
					const count = getSectionCount(el);
					const next = expand || count > 0 ? "1" : "0";
					el.dataset.heroExpanded = next;
					el.dataset.heroUserToggled = "1";
					const hdr = el.querySelector(`:scope > .${ACC_HEADER_CLASS}`);
					if (hdr) hdr.setAttribute("aria-expanded", String(next === "1"));
				});
				updateExtraToolbar$1(view, foundSections);
				requestAnimationFrame(() => {
					syncAllContainers$1(view);
					dispatchResizeSync$1();
				});
			});
		}
		updateExtraToolbar$1(view, foundSections);
		return {
			sections: foundSections.map(({ cls, el }) => ({
				cls,
				count: getSectionCount(el),
				expanded: el.dataset.heroExpanded === "1"
			})),
			changed
		};
	}
	function initIupCompact(path) {
		if (!IUP_PATH_RE.test(path)) return false;
		addStyle(buildStyles$3());
		let compact = isCompactEnabled$2();
		let observer = null;
		let rafId = 0;
		let lastDetailInfo = {
			rowsCount: 0,
			halfRows: 0
		};
		let lastExtraSections = [];
		function updateToggleButton(btn) {
			btn.classList.toggle("is-active", compact);
			btn.setAttribute("aria-pressed", String(compact));
			btn.textContent = compact ? "Компактный вид: ВКЛ" : "Компактный вид: ВЫКЛ";
			btn.title = compact ? "Переключить на стандартный вид страницы ИУП" : "Включить компактный вид страницы ИУП";
		}
		function applyMode(view) {
			view.classList.toggle(COMPACT_CLASS$2, compact);
			const btn = document.getElementById(BTN_ID$2);
			if (btn) updateToggleButton(btn);
		}
		function ensureToggleButton(view) {
			const navGroup = view.querySelector(".content-page-navigations .nav-btn-group");
			if (!navGroup) return;
			navGroup.classList.add(TOOLBAR_CLASS);
			let btn = document.getElementById(BTN_ID$2);
			if (btn) {
				updateToggleButton(btn);
				return;
			}
			btn = document.createElement("button");
			btn.id = BTN_ID$2;
			btn.type = "button";
			updateToggleButton(btn);
			btn.addEventListener("click", () => {
				compact = !compact;
				saveCompactEnabled$2(compact);
				applyMode(view);
				requestAnimationFrame(() => {
					syncAllContainers$1(view);
					dispatchResizeSync$1();
				});
			});
			navGroup.prepend(btn);
		}
		function refresh(view, forceSync = false) {
			ensureToggleButton(view);
			applyMode(view);
			lastDetailInfo = enhanceDetailCard$1(view);
			const subjChanged = enhanceSubjectTable(view);
			const extraResult = enhanceExtraSections$1(view);
			lastExtraSections = extraResult.sections;
			if (subjChanged || extraResult.changed || forceSync) dispatchResizeSync$1();
		}
		function scheduleRefresh(view) {
			if (rafId) return;
			rafId = requestAnimationFrame(() => {
				rafId = 0;
				refresh(view, false);
			});
		}
		waitForElement(".individual-education-plan-view", () => {
			const view = document.querySelector(".individual-education-plan-view");
			if (!view) return;
			refresh(view, true);
			window.addEventListener("resize", () => {
				syncAllContainers$1(view);
			});
			if (observer) observer.disconnect();
			observer = new MutationObserver(() => {
				scheduleRefresh(view);
			});
			observer.observe(view, {
				childList: true,
				subtree: true
			});
		});
		registerDebugState("iupView", () => {
			const subjContainer = document.querySelector(".individual-education-plan-view .subject-index .container-table");
			const detailWrap = document.querySelector(".individual-education-plan-view .viewTableWrapper");
			return {
				compact,
				detailHeight: detailWrap ? Math.round(detailWrap.getBoundingClientRect().height) : null,
				detailRowsCount: lastDetailInfo.rowsCount,
				detailHalfRows: lastDetailInfo.halfRows,
				subjectScrollWidth: subjContainer ? subjContainer.scrollWidth : null,
				subjectClientWidth: subjContainer ? subjContainer.clientWidth : null,
				extraSections: lastExtraSections
			};
		});
		return true;
	}
	var BUTTON_STYLE = `
    margin-left: 10px;
    padding: 6px;
    color: black;
    background: #ffffff00;
    border-radius: 50%;
    text-decoration: none;
    font-size: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
    transition: all 0.3s ease;
    position: relative;
`;
	var TOOLTIP_STYLE = `
    position: absolute;
    top: -32px;
    left: 50%;
    transform: translateX(-50%);
    background: rgba(0, 0, 0, 0.75);
    color: white;
    padding: 4px 8px;
    border-radius: 4px;
    font-size: 12px;
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s ease;
    z-index: 9999;
`;
	function createButtons(studentId, containerElement, buttons) {
		if (!containerElement || !containerElement.parentNode) return;
		if (containerElement.parentElement && containerElement.parentElement.classList.contains("hero-nav-header-wrap")) return;
		const wrapper = document.createElement("div");
		wrapper.className = "hero-nav-header-wrap";
		wrapper.style.display = "inline-flex";
		wrapper.style.alignItems = "center";
		wrapper.style.gap = "8px";
		containerElement.parentNode.insertBefore(wrapper, containerElement);
		wrapper.appendChild(containerElement);
		buttons.forEach(({ label, url, icon, onClick }) => {
			const button = document.createElement("a");
			button.href = url ? url(studentId) : "#";
			button.className = "hero-nav-btn";
			button.innerText = icon;
			button.style.cssText = BUTTON_STYLE;
			if (typeof onClick === "function") button.addEventListener("click", (event) => {
				onClick(event, studentId);
			});
			const tooltip = document.createElement("span");
			tooltip.className = "hero-nav-tooltip";
			tooltip.textContent = label;
			tooltip.style.cssText = TOOLTIP_STYLE;
			button.appendChild(tooltip);
			button.onmouseenter = () => {
				button.style.transform = "scale(1.15)";
				tooltip.style.opacity = "1";
			};
			button.onmouseleave = () => {
				button.style.transform = "scale(1)";
				tooltip.style.opacity = "0";
			};
			wrapper.appendChild(button);
		});
	}
	function transliterateToLatin(text) {
		const map = {
			"а": "a",
			"ә": "a",
			"б": "b",
			"в": "v",
			"г": "g",
			"ғ": "g",
			"д": "d",
			"е": "e",
			"ё": "yo",
			"ж": "zh",
			"з": "z",
			"и": "i",
			"й": "y",
			"к": "k",
			"қ": "k",
			"л": "l",
			"м": "m",
			"н": "n",
			"ң": "n",
			"о": "o",
			"ө": "o",
			"п": "p",
			"р": "r",
			"с": "s",
			"т": "t",
			"у": "u",
			"ұ": "u",
			"ү": "u",
			"ф": "f",
			"х": "kh",
			"һ": "h",
			"ц": "ts",
			"ч": "ch",
			"ш": "sh",
			"щ": "shch",
			"ъ": "",
			"ы": "y",
			"і": "i",
			"ь": "",
			"э": "e",
			"ю": "yu",
			"я": "ya"
		};
		let result = "";
		for (let i = 0; i < text.length; i++) {
			const char = text[i];
			const lower = char.toLowerCase();
			if (!(lower in map)) {
				result += char;
				continue;
			}
			const mapped = map[lower];
			if (!(char !== lower) || !mapped) result += mapped;
			else {
				const nextChar = text[i + 1] || "";
				const isNextUpper = nextChar !== nextChar.toLowerCase() && nextChar === nextChar.toUpperCase();
				result += isNextUpper ? mapped.toUpperCase() : mapped.charAt(0).toUpperCase() + mapped.slice(1);
			}
		}
		return result;
	}
	function attachTranslitButton({ btnId, targetInput, sourceInputs, emptyAlertText }) {
		if (!targetInput || document.getElementById(btnId)) return;
		const btn = document.createElement("button");
		btn.id = btnId;
		btn.textContent = "На латиницу";
		btn.type = "button";
		btn.style.cssText = `
        margin-top: 6px;
        padding: 5px 10px;
        cursor: pointer;
        background-color: #0056b3;
        color: white;
        border: none;
        border-radius: 4px;
        font-size: 12px;
        vertical-align: middle;
    `;
		targetInput.parentNode.insertBefore(btn, targetInput.nextSibling);
		btn.addEventListener("click", function(e) {
			e.preventDefault();
			let sourceValue = "";
			for (const input of sourceInputs) if (input && input.value.trim() !== "") {
				sourceValue = input.value.trim();
				break;
			}
			if (sourceValue !== "") {
				targetInput.value = transliterateToLatin(sourceValue);
				targetInput.dispatchEvent(new Event("input", { bubbles: true }));
				targetInput.dispatchEvent(new Event("change", { bubbles: true }));
			} else alert(emptyAlertText);
		});
	}
	function initGraduateUpdateForm() {
		waitForElement("#email", (emailInput) => {
			const form = emailInput.closest("form") || document;
			const lastNameEnInput = document.getElementById("sur_name_en") || findInputByLabel(form, "Фамилия En");
			const firstNameEnInput = findInputByLabel(form, "Имя En") || form.querySelector("#name_en, #first_name_en");
			const lastNameInput = findInputByLabel(form, "Фамилия") || form.querySelector("#sur_name, #surname, #last_name");
			const lastNameDocInput = findInputByLabel(form, "Фамилия (удостоверение)");
			attachTranslitButton({
				btnId: "translit-first-name-btn",
				targetInput: firstNameEnInput,
				sourceInputs: [findInputByLabel(form, "Имя") || form.querySelector("#first_name, #name"), findInputByLabel(form, "Имя (удостоверение)")],
				emptyAlertText: "Заполните поле \"Имя\" перед транслитерацией."
			});
			attachTranslitButton({
				btnId: "translit-last-name-btn",
				targetInput: lastNameEnInput,
				sourceInputs: [lastNameInput, lastNameDocInput],
				emptyAlertText: "Заполните поле \"Фамилия\" перед транслитерацией."
			});
			if (lastNameEnInput && emailInput && !document.getElementById("generate-email-btn")) {
				const btn = document.createElement("button");
				btn.id = "generate-email-btn";
				btn.textContent = "Сгенерировать Email";
				btn.type = "button";
				btn.style.cssText = "margin-left: 10px; padding: 6px 12px; cursor: pointer; background-color: #0056b3; color: white; border: none; border-radius: 4px; font-size: 12px; vertical-align: middle;";
				emailInput.parentNode.insertBefore(btn, emailInput.nextSibling);
				btn.addEventListener("click", function(e) {
					e.preventDefault();
					const lastName = lastNameEnInput.value.trim();
					if (lastName !== "") {
						emailInput.value = lastName + "@k.kz";
						emailInput.dispatchEvent(new Event("input", { bubbles: true }));
						emailInput.dispatchEvent(new Event("change", { bubbles: true }));
					} else alert("Заполните поле \"Фамилия En\" перед генерацией email.");
				});
			}
		});
	}
	var BACKDROP_ID = "hero-ref-modal-backdrop";
	var COMPANY_STORAGE_KEY = "hero-study-ref-company-id";
	var optionsCache = new Map();
	var stylesInjected = false;
	var debugRegistered = false;
	var lastState = {
		open: false,
		loading: false,
		companiesCount: 0,
		templatesCount: 0,
		learnerId: null,
		formAction: null
	};
	function buildStyles$2() {
		return `
#${BACKDROP_ID} {
    position: fixed;
    inset: 0;
    z-index: 100050;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(15, 23, 42, 0.52);
    backdrop-filter: blur(2px);
    box-sizing: border-box;
    font-family: SFProDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

#${BACKDROP_ID}.is-open {
    display: flex;
}

#${BACKDROP_ID} .hero-ref-modal {
    width: 100%;
    max-width: 520px;
    background: #ffffff;
    border: 1px solid #d3dbe8;
    border-radius: 12px;
    box-shadow: 0 20px 50px rgba(15, 23, 42, 0.28);
    overflow: hidden;
    color: #191d22;
    box-sizing: border-box;
}

#${BACKDROP_ID} .hero-ref-modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 16px 20px;
    border-bottom: 1px solid #e6ebf2;
}

#${BACKDROP_ID} .hero-ref-modal-title {
    margin: 0;
    font-size: 18px;
    font-weight: 700;
    color: #191d22;
    line-height: 1.25;
}

#${BACKDROP_ID} .hero-ref-header-actions {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    flex-shrink: 0;
}

#${BACKDROP_ID} .hero-ref-all-link {
    font-size: 12.5px;
    font-weight: 600;
    color: #2d67c4;
    text-decoration: none;
    white-space: nowrap;
}

#${BACKDROP_ID} .hero-ref-all-link:hover {
    color: #1d4f9c;
    text-decoration: underline;
}

#${BACKDROP_ID} .hero-ref-modal-close {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: transparent;
    color: #64748b;
    font-size: 22px;
    line-height: 1;
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;
}

#${BACKDROP_ID} .hero-ref-modal-close:hover {
    background: #eef1f5;
    color: #191d22;
}

#${BACKDROP_ID} .hero-ref-modal-body {
    padding: 18px 20px 8px;
}

#${BACKDROP_ID} .hero-ref-status-box {
    padding: 18px 14px;
    text-align: center;
    font-size: 13px;
    color: #576478;
}

#${BACKDROP_ID} .hero-ref-status-box.is-error {
    color: #c62828;
    background: #fff1f2;
    border: 1px solid #fecdd3;
    border-radius: 8px;
    margin-bottom: 12px;
}

#${BACKDROP_ID} .hero-ref-retry-btn {
    margin-top: 10px;
    height: 30px;
    padding: 0 14px;
    border-radius: 15px;
    border: 1px solid #2d67c4;
    background: #ffffff;
    color: #2d67c4;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
}

#${BACKDROP_ID} .hero-ref-retry-btn:hover {
    background: #eef4ff;
}

#${BACKDROP_ID} .hero-ref-field {
    margin-bottom: 14px;
}

#${BACKDROP_ID} .hero-ref-field label {
    display: block;
    margin-bottom: 6px;
    font-size: 12.5px;
    font-weight: 600;
    color: #323945;
}

#${BACKDROP_ID} .hero-ref-req {
    color: #d14124;
    margin-left: 2px;
}

#${BACKDROP_ID} .hero-ref-student-box {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 38px;
    padding: 7px 12px;
    border-radius: 6px;
    border: 1px solid #d3dbe8;
    background: #f7f9fc;
    color: #191d22;
    font-size: 13.5px;
    font-weight: 500;
    box-sizing: border-box;
}

#${BACKDROP_ID} .hero-ref-student-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

#${BACKDROP_ID} .hero-ref-student-id {
    font-size: 11.5px;
    font-weight: 600;
    color: #64748b;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    flex-shrink: 0;
}

#${BACKDROP_ID} .hero-ref-select {
    width: 100%;
    height: 38px;
    padding: 0 10px;
    border-radius: 6px;
    border: 1px solid #c5d0de;
    background: #ffffff;
    color: #191d22;
    font-size: 13px;
    box-sizing: border-box;
    outline: none;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

#${BACKDROP_ID} .hero-ref-select:focus {
    border-color: #2d67c4;
    box-shadow: 0 0 0 2px rgba(45, 103, 196, 0.2);
}

#${BACKDROP_ID} .hero-ref-select.is-invalid {
    border-color: #d14124;
    box-shadow: 0 0 0 2px rgba(209, 65, 36, 0.16);
}

#${BACKDROP_ID} .hero-ref-error {
    display: none;
    margin-top: 5px;
    font-size: 12px;
    color: #c62828;
}

#${BACKDROP_ID} .hero-ref-error.is-visible {
    display: block;
}

#${BACKDROP_ID} .hero-ref-modal-footer {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 10px;
    padding: 12px 20px 16px;
}

#${BACKDROP_ID} .hero-ref-btn-cancel,
#${BACKDROP_ID} .hero-ref-btn-submit {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 36px;
    padding: 0 18px;
    border-radius: 18px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, opacity 0.15s ease;
    box-sizing: border-box;
}

#${BACKDROP_ID} .hero-ref-btn-cancel {
    border: 1px solid #d3dbe8;
    background: #ffffff;
    color: #323945;
}

#${BACKDROP_ID} .hero-ref-btn-cancel:hover {
    background: #f4f7fb;
    border-color: #b4c2d4;
}

#${BACKDROP_ID} .hero-ref-btn-submit {
    border: 1px solid #2d67c4;
    background: #2d67c4;
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(45, 103, 196, 0.25);
}

#${BACKDROP_ID} .hero-ref-btn-submit:hover:not(:disabled) {
    background: #2355a6;
    border-color: #2355a6;
}

#${BACKDROP_ID} .hero-ref-btn-submit:disabled {
    opacity: 0.55;
    cursor: not-allowed;
}
`;
	}
	function readSavedCompanyId() {
		try {
			return localStorage.getItem(COMPANY_STORAGE_KEY) || "";
		} catch (_) {
			return "";
		}
	}
	function saveCompanyId(value) {
		try {
			if (value) localStorage.setItem(COMPANY_STORAGE_KEY, value);
		} catch (_) {}
	}
	function getFreshCsrf(fallbackParam, fallbackToken) {
		return {
			param: document.querySelector("meta[name=\"csrf-param\"]")?.getAttribute("content") || fallbackParam || "_csrf-backend",
			token: document.querySelector("meta[name=\"csrf-token\"]")?.getAttribute("content") || fallbackToken || ""
		};
	}
	function extractOptions(selectEl) {
		if (!selectEl) return [];
		const seen = new Set();
		const list = [];
		Array.from(selectEl.querySelectorAll("option")).forEach((opt) => {
			const value = (opt.value || "").trim();
			if (!value || seen.has(value)) return;
			seen.add(value);
			list.push({
				value,
				label: (opt.textContent || "").replace(/\s+/g, " ").trim()
			});
		});
		return list;
	}
	async function fetchReferenceOptions(lang) {
		if (optionsCache.has(lang)) return optionsCache.get(lang);
		const promise = (async () => {
			const url = `/${lang}/reference/index`;
			const response = await fetch(url, { credentials: "same-origin" });
			if (!response.ok) throw new Error(`HTTP ${response.status}`);
			const html = await response.text();
			const doc = new DOMParser().parseFromString(html, "text/html");
			const form = doc.querySelector("#contingentForm") || doc.querySelector("form[action*=\"/reference/preview\"]");
			const companySelect = form?.querySelector("#company_id, select[name=\"company_id\"]") || doc.querySelector("#company_id");
			const templateSelect = form?.querySelector("#document_template_id, select[name=\"document_template_id\"]") || doc.querySelector("#document_template_id");
			const companies = extractOptions(companySelect);
			const templates = extractOptions(templateSelect);
			if (templates.length === 0) throw new Error("Не найден список шаблонов справок");
			const formCsrfInput = form?.querySelector("input[type=\"hidden\"][name*=\"csrf\"]");
			const csrfParam = formCsrfInput?.getAttribute("name") || "_csrf-backend";
			const csrfToken = formCsrfInput?.getAttribute("value") || "";
			return {
				action: form?.getAttribute("action") || `/${lang}/reference/preview`,
				csrfParam,
				csrfToken,
				companies,
				templates
			};
		})().catch((err) => {
			optionsCache.delete(lang);
			throw err;
		});
		optionsCache.set(lang, promise);
		return promise;
	}
	function populateSelect(selectEl, placeholder, items, selectedValue) {
		selectEl.innerHTML = "";
		const phOpt = document.createElement("option");
		phOpt.value = "";
		phOpt.textContent = placeholder;
		selectEl.appendChild(phOpt);
		items.forEach(({ value, label }) => {
			const opt = document.createElement("option");
			opt.value = value;
			opt.textContent = label;
			if (selectedValue && value === selectedValue) opt.selected = true;
			selectEl.appendChild(opt);
		});
	}
	function ensureModalElements() {
		let backdrop = document.getElementById(BACKDROP_ID);
		if (backdrop) return backdrop;
		backdrop = document.createElement("div");
		backdrop.id = BACKDROP_ID;
		backdrop.className = "hero-ref-modal-backdrop";
		backdrop.setAttribute("role", "dialog");
		backdrop.setAttribute("aria-modal", "true");
		backdrop.setAttribute("aria-labelledby", "hero-ref-modal-title");
		backdrop.innerHTML = `
        <div class="hero-ref-modal">
            <div class="hero-ref-modal-header">
                <h2 id="hero-ref-modal-title" class="hero-ref-modal-title">Сформировать Справку</h2>
                <div class="hero-ref-header-actions">
                    <a class="hero-ref-all-link" href="/ru/reference/index" target="_blank" rel="noopener">Все справки →</a>
                    <button type="button" class="hero-ref-modal-close" aria-label="Закрыть">×</button>
                </div>
            </div>
            <form id="hero-ref-form" method="post" target="_blank" novalidate>
                <input type="hidden" id="hero-ref-csrf" name="_csrf-backend" value="">
                <input type="hidden" id="hero-ref-learner-id" name="learner_id" value="">
                <div class="hero-ref-modal-body">
                    <div class="hero-ref-status-box" id="hero-ref-loading">Загрузка шаблонов…</div>
                    <div class="hero-ref-status-box is-error" id="hero-ref-error-box" style="display:none;">
                        <div id="hero-ref-error-text">Не удалось загрузить форму справок.</div>
                        <button type="button" class="hero-ref-retry-btn" id="hero-ref-retry">Повторить</button>
                    </div>
                    <div id="hero-ref-fields" style="display:none;">
                        <div class="hero-ref-field">
                            <label>ФИО студента</label>
                            <div class="hero-ref-student-box">
                                <span class="hero-ref-student-name" id="hero-ref-student-name"></span>
                                <span class="hero-ref-student-id" id="hero-ref-student-id-badge"></span>
                            </div>
                        </div>
                        <div class="hero-ref-field">
                            <label for="hero-ref-company">Организация</label>
                            <select id="hero-ref-company" class="hero-ref-select" name="company_id"></select>
                        </div>
                        <div class="hero-ref-field">
                            <label for="hero-ref-template">Шаблон документа<span class="hero-ref-req">*</span></label>
                            <select id="hero-ref-template" class="hero-ref-select" name="document_template_id" required></select>
                            <div id="hero-ref-template-error" class="hero-ref-error">Необходимо выбрать шаблон документа.</div>
                        </div>
                    </div>
                </div>
                <div class="hero-ref-modal-footer">
                    <button type="button" class="hero-ref-btn-cancel" id="hero-ref-cancel">× Отмена</button>
                    <button type="submit" class="hero-ref-btn-submit" id="hero-ref-submit" disabled>✓ Продолжить</button>
                </div>
            </form>
        </div>
    `;
		document.body.appendChild(backdrop);
		const closeModal = () => {
			backdrop.classList.remove("is-open");
			lastState.open = false;
		};
		backdrop.querySelector(".hero-ref-modal-close")?.addEventListener("click", closeModal);
		backdrop.querySelector("#hero-ref-cancel")?.addEventListener("click", closeModal);
		backdrop.addEventListener("click", (event) => {
			if (event.target === backdrop) closeModal();
		});
		document.addEventListener("keydown", (event) => {
			if (event.key === "Escape" && backdrop.classList.contains("is-open")) closeModal();
		});
		const templateSelect = backdrop.querySelector("#hero-ref-template");
		const templateError = backdrop.querySelector("#hero-ref-template-error");
		const form = backdrop.querySelector("#hero-ref-form");
		const companySelect = backdrop.querySelector("#hero-ref-company");
		const csrfInput = backdrop.querySelector("#hero-ref-csrf");
		const clearTemplateError = () => {
			templateSelect?.classList.remove("is-invalid");
			templateError?.classList.remove("is-visible");
		};
		templateSelect?.addEventListener("change", clearTemplateError);
		form?.addEventListener("submit", (event) => {
			if (!(templateSelect?.value || "").trim()) {
				event.preventDefault();
				templateSelect?.classList.add("is-invalid");
				templateError?.classList.add("is-visible");
				templateSelect?.focus();
				return;
			}
			clearTemplateError();
			const fresh = getFreshCsrf(csrfInput?.getAttribute("name") || "_csrf-backend", csrfInput?.value || "");
			if (csrfInput) {
				csrfInput.name = fresh.param;
				csrfInput.value = fresh.token;
			}
			saveCompanyId(companySelect?.value || "");
			setTimeout(() => {
				closeModal();
			}, 0);
		});
		return backdrop;
	}
	function openReferenceModal({ learnerId, learnerName, lang = "ru" }) {
		if (!stylesInjected) {
			addStyle(buildStyles$2());
			stylesInjected = true;
		}
		if (!debugRegistered) {
			registerDebugState("referenceModal", () => ({ ...lastState }));
			debugRegistered = true;
		}
		const backdrop = ensureModalElements();
		const form = backdrop.querySelector("#hero-ref-form");
		const allLink = backdrop.querySelector(".hero-ref-all-link");
		const csrfInput = backdrop.querySelector("#hero-ref-csrf");
		const learnerIdInput = backdrop.querySelector("#hero-ref-learner-id");
		const studentNameEl = backdrop.querySelector("#hero-ref-student-name");
		const studentIdBadge = backdrop.querySelector("#hero-ref-student-id-badge");
		const companySelect = backdrop.querySelector("#hero-ref-company");
		const templateSelect = backdrop.querySelector("#hero-ref-template");
		const templateError = backdrop.querySelector("#hero-ref-template-error");
		const loadingEl = backdrop.querySelector("#hero-ref-loading");
		const errorBox = backdrop.querySelector("#hero-ref-error-box");
		const errorText = backdrop.querySelector("#hero-ref-error-text");
		const retryBtn = backdrop.querySelector("#hero-ref-retry");
		const fieldsEl = backdrop.querySelector("#hero-ref-fields");
		const submitBtn = backdrop.querySelector("#hero-ref-submit");
		const safeLang = (lang || "ru").toLowerCase();
		if (allLink) allLink.href = `/${safeLang}/reference/index`;
		if (learnerIdInput) learnerIdInput.value = String(learnerId || "");
		if (studentNameEl) studentNameEl.textContent = learnerName || `Студент #${learnerId}`;
		if (studentIdBadge) studentIdBadge.textContent = learnerId ? `ID: ${learnerId}` : "";
		templateSelect?.classList.remove("is-invalid");
		templateError?.classList.remove("is-visible");
		lastState.open = true;
		lastState.learnerId = String(learnerId || "");
		backdrop.classList.add("is-open");
		const loadOptions = () => {
			lastState.loading = true;
			if (loadingEl) loadingEl.style.display = "block";
			if (errorBox) errorBox.style.display = "none";
			if (fieldsEl) fieldsEl.style.display = "none";
			if (submitBtn) submitBtn.disabled = true;
			fetchReferenceOptions(safeLang).then((data) => {
				lastState.loading = false;
				lastState.companiesCount = data.companies.length;
				lastState.templatesCount = data.templates.length;
				lastState.formAction = data.action;
				if (form) form.action = data.action;
				const fresh = getFreshCsrf(data.csrfParam, data.csrfToken);
				if (csrfInput) {
					csrfInput.name = fresh.param;
					csrfInput.value = fresh.token;
				}
				const savedCompany = readSavedCompanyId();
				let defaultCompany = "";
				if (data.companies.length === 1) defaultCompany = data.companies[0].value;
				else if (savedCompany && data.companies.some((c) => c.value === savedCompany)) defaultCompany = savedCompany;
				else if (data.companies.length > 0) defaultCompany = data.companies[0].value;
				populateSelect(companySelect, "Выберите организацию ...", data.companies, defaultCompany);
				populateSelect(templateSelect, "Выберите шаблон ...", data.templates, "");
				if (loadingEl) loadingEl.style.display = "none";
				if (fieldsEl) fieldsEl.style.display = "block";
				if (submitBtn) submitBtn.disabled = false;
				requestAnimationFrame(() => {
					templateSelect?.focus();
				});
			}).catch((err) => {
				lastState.loading = false;
				if (loadingEl) loadingEl.style.display = "none";
				if (errorBox) errorBox.style.display = "block";
				if (errorText) errorText.textContent = `Не удалось загрузить форму справок (${err?.message || "ошибка сети"}).`;
			});
		};
		if (retryBtn) retryBtn.onclick = () => {
			optionsCache.delete(safeLang);
			loadOptions();
		};
		loadOptions();
	}
	function initNavigation(path) {
		if (path.includes("/ru/learner/view")) {
			waitForElement("h1", (headerElement) => {
				const studentId = new URLSearchParams(window.location.search).get("id");
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, headerElement, [{
					label: "Транскрипт",
					url: (id) => `/ru/transcript/${id}`,
					icon: "📄"
				}, {
					label: "Диплом",
					url: (id) => `/ru/diplom/view?id=${id}`,
					icon: "🎓"
				}]);
			});
			return ["navigation:learner-view"];
		}
		if (path.includes("/ru/learner/")) {
			waitForElement("h1.ellipse-text.line-2", (studentNameElement) => {
				const studentId = window.location.pathname.split("/").pop();
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, studentNameElement, [
					{
						label: "Транскрипт",
						url: (id) => `/ru/transcript/${id}`,
						icon: "📄"
					},
					{
						label: "Диплом",
						url: (id) => `/ru/diplom/view?id=${id}`,
						icon: "🎓"
					},
					{
						label: "Расписание",
						url: (id) => `/ru/schedule-learner/view/?id=${id}`,
						icon: "🗓️"
					},
					{
						label: "Успеваемость",
						url: (id) => `/ru/report/learner-report?year_id=12&semester_id=112&qualification_id=4&learner_id=${id}`,
						icon: "💼"
					}
				]);
			});
			return ["navigation:learner"];
		}
		if (path.includes("/ru/diplom/view")) {
			waitForElement("h1", (headerElement) => {
				const studentId = new URLSearchParams(window.location.search).get("id");
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, headerElement, [{
					label: "Профиль студента",
					url: (id) => `/ru/learner/${id}`,
					icon: "👤"
				}]);
			});
			return ["navigation:diplom-view"];
		}
		if (path.includes("/ru/diplom/")) {
			waitForElement("h1", (headerElement) => {
				const studentId = window.location.pathname.split("/").pop();
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, headerElement, [{
					label: "Профиль студента",
					url: (id) => `/ru/learner/${id}`,
					icon: "👤"
				}]);
			});
			return ["navigation:diplom"];
		}
		if (path.includes("/ru/graduate/")) {
			const matched = ["navigation:graduate"];
			waitForElement("h1.ellipse-text.line-2", (studentNameElement) => {
				const studentId = window.location.pathname.split("/").pop();
				if (!studentId || isNaN(studentId)) return;
				createButtons(studentId, studentNameElement, [{
					label: "Транскрипт",
					url: (id) => `/ru/transcript/${id}`,
					icon: "📄"
				}, {
					label: "Диплом",
					url: (id) => `/ru/diplom/view?id=${id}`,
					icon: "🎓"
				}]);
			});
			if (path.includes("/ru/graduate/update")) {
				initGraduateUpdateForm();
				matched.push("graduate-update-form");
			}
			return matched;
		}
		if (path.includes("/ru/sync-data/view")) {
			waitForElement("h1", (headerElement) => {
				const id = new URLSearchParams(window.location.search).get("id");
				if (!id || isNaN(id)) return;
				createButtons(id, headerElement, [
					{
						label: "Синхронизировать",
						url: () => `/ru/sync-data/create${window.location.search}`,
						icon: "🔄"
					},
					{
						label: "ИУПы активные",
						url: (currentId) => `/ru/individual-education-plan/index?learner_id=${currentId}`,
						icon: "📋"
					},
					{
						label: "ИУПы архивные",
						url: (currentId) => `/ru/individual-education-plan/archive?learner_id=${currentId}`,
						icon: "🗄"
					}
				]);
			});
			return ["navigation:sync-data-view"];
		}
		if (/\/individual-education-plan\/(?:view(?:-[a-z-]+)?|\d+)(?:\/|$)/i.test(path)) {
			waitForElement(".individual-education-plan-view .content-page-navigations h1", (headerElement) => {
				const match = (document.querySelector(".individual-education-plan-view table.detail-view a[href*=\"/learner/\"]")?.getAttribute("href") || "").match(/\/learner\/(?:view\?id=)?(\d+)/);
				const learnerId = match ? match[1] : null;
				if (!learnerId) return;
				const langMatch = path.match(/^\/(ru|kk|en)(?:\/|$)/i);
				const lang = langMatch ? langMatch[1].toLowerCase() : "ru";
				createButtons(learnerId, headerElement, [{
					label: "Транскрипт",
					url: (id) => `/${lang}/transcript/${id}`,
					icon: "📄"
				}]);
			});
			return ["navigation:iup-view"];
		}
		if (/^\/(ru|kk|en)\/transcript\/(?:view|\d+)(?:\/|$)/i.test(path)) {
			waitForElement(".page-content--wrapper .transcript-view h1", (headerElement) => {
				const pathMatch = path.match(/^\/(ru|kk|en)\/transcript\/(\d+)(?:\/|$)/i);
				const langMatch = path.match(/^\/(ru|kk|en)(?:\/|$)/i);
				const lang = langMatch ? langMatch[1].toLowerCase() : "ru";
				let studentId = pathMatch ? pathMatch[2] : new URLSearchParams(window.location.search).get("id");
				if (!studentId || isNaN(studentId)) {
					const m = (document.querySelector(".transcript-view table.detail-view a[href*=\"/learner/\"]")?.getAttribute("href") || "").match(/\/learner\/(?:view\?id=)?(\d+)/);
					studentId = m ? m[1] : null;
				}
				if (!studentId) return;
				const learnerName = (headerElement.textContent || "").replace(/\s+/g, " ").trim();
				createButtons(studentId, headerElement, [
					{
						label: "ИУПы активные",
						url: (id) => `/${lang}/individual-education-plan/index?learner_id=${id}`,
						icon: "📋"
					},
					{
						label: "Диплом",
						url: (id) => `/${lang}/diplom/view?id=${id}`,
						icon: "🎓"
					},
					{
						label: "Справки",
						url: () => `/${lang}/reference/index`,
						icon: "📑",
						onClick: (event, id) => {
							if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
							event.preventDefault();
							openReferenceModal({
								learnerId: id,
								learnerName,
								lang
							});
						}
					}
				]);
			});
			return ["navigation:transcript-view"];
		}
		return [];
	}
	var STORAGE_KEY$1 = "hero-study-sync-compact";
	var ROOT_CLASS = "hero-sync-view-root";
	var COMPACT_CLASS$1 = "hero-sync-compact";
	var TOPBAR_CLASS = "hero-sync-topbar";
	var MAIN_CARD_CLASS = "hero-sync-main-card";
	var RAW_SECTIONS_CLASS = "hero-sync-raw-sections";
	var DASHBOARD_CLASS = "hero-sync-dashboard";
	var BTN_ID$1 = "hero-sync-compact-toggle";
	var COPY_ALL_BTN_ID = "hero-sync-copy-all";
	var TOGGLE_OK_BTN_ID = "hero-sync-toggle-ok";
	var HALF_ROWS_VAR$1 = "--hero-sync-half-rows";
	var SYNC_PATH_RE = /^\/(?:ru|kk|en)\/sync-data\/view(?:\/|$)/i;
	var FILTER_ALL = "all";
	var FILTER_CRITICAL = "critical";
	var FILTER_ERROR = "error";
	var FILTER_OK = "ok";
	var FILTER_SKIPPED = "skipped";
	function buildStyles$1() {
		const root = `.${ROOT_CLASS}.${COMPACT_CLASS$1}`;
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

#${BTN_ID$1} {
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

#${BTN_ID$1}:hover {
    border-color: #2d67c4;
    color: #2d67c4;
}

#${BTN_ID$1}.is-active {
    background: #2d67c4;
    border-color: #2d67c4;
    color: #ffffff;
    box-shadow: 0 4px 10px rgba(45, 103, 196, 0.25);
}

#${BTN_ID$1}.is-active:hover {
    background: #2355a6;
    border-color: #2355a6;
    color: #ffffff;
}

#${BTN_ID$1}::before {
    content: "";
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: #9aa5b5;
    flex-shrink: 0;
}

#${BTN_ID$1}.is-active::before {
    background: #9effb8;
}

/* Переключение между исходным видом и компактным дашбордом */
.${ROOT_CLASS}:not(.${COMPACT_CLASS$1}) .${DASHBOARD_CLASS} {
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
    grid-template-rows: repeat(var(${HALF_ROWS_VAR$1}, 3), auto) !important;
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
	function isCompactEnabled$1() {
		try {
			return localStorage.getItem(STORAGE_KEY$1) !== "0";
		} catch (_) {
			return true;
		}
	}
	function saveCompactEnabled$1(enabled) {
		try {
			localStorage.setItem(STORAGE_KEY$1, enabled ? "1" : "0");
		} catch (_) {}
	}
	function normalizeInline(str) {
		return (str || "").replace(/\s+/g, " ").trim();
	}
	function splitErrorLines(cell) {
		if (!cell) return [];
		const clone = cell.cloneNode(true);
		clone.querySelectorAll("br").forEach((br) => {
			br.replaceWith("\n");
		});
		return (clone.textContent || "").split(/\r?\n/).map((line) => line.replace(/[ \t\f\v]+/g, " ").trim()).filter(Boolean);
	}
	function copyTextToClipboard(text) {
		if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
		return fallbackCopy(text);
	}
	function fallbackCopy(text) {
		return new Promise((resolve, reject) => {
			const ta = document.createElement("textarea");
			ta.value = text;
			ta.setAttribute("readonly", "");
			ta.style.position = "fixed";
			ta.style.top = "-9999px";
			ta.style.left = "-9999px";
			document.body.appendChild(ta);
			ta.select();
			try {
				const ok = document.execCommand("copy");
				document.body.removeChild(ta);
				if (ok) resolve();
				else reject(new Error("execCommand copy failed"));
			} catch (err) {
				document.body.removeChild(ta);
				reject(err);
			}
		});
	}
	function flashCopied(btn, originalText) {
		if (!btn) return;
		btn.classList.add("is-copied");
		btn.textContent = "Скопировано";
		clearTimeout(btn._heroCopyTimer);
		btn._heroCopyTimer = setTimeout(() => {
			btn.classList.remove("is-copied");
			btn.textContent = originalText;
		}, 1500);
	}
	function findSyncRoot() {
		const known = document.querySelector(".absence-type-view");
		if (known && known.querySelector(".viewTableWrapper table.detail-view")) return known;
		const firstWrap = document.querySelector(".page-content .viewTableWrapper");
		if (firstWrap?.parentElement) return firstWrap.parentElement;
		return null;
	}
	function findMainAndRawSections(root) {
		const firstWrap = root.querySelector(":scope > .viewTableWrapper");
		if (!firstWrap) return {
			mainWrap: null,
			rawContainer: null,
			sectionWrappers: []
		};
		const siblingContainer = Array.from(root.children).find((el) => el !== firstWrap && !el.classList.contains(DASHBOARD_CLASS) && !el.classList.contains("content-page-navigations") && el.querySelectorAll(".viewTableWrapper").length > 0);
		if (siblingContainer) return {
			mainWrap: firstWrap,
			rawContainer: siblingContainer,
			sectionWrappers: Array.from(siblingContainer.querySelectorAll(".viewTableWrapper"))
		};
		const directWrappers = Array.from(root.querySelectorAll(":scope > .viewTableWrapper")).slice(1);
		return {
			mainWrap: firstWrap,
			rawContainer: directWrappers.length > 0 ? null : null,
			sectionWrappers: directWrappers
		};
	}
	function classifyMainSyncStatus(text) {
		const lower = text.toLowerCase();
		if (/критич|critical|не удалось|ошибка синхр|сбой|failed/.test(lower) && !/с ошибками/.test(lower)) return "is-error";
		if (/с ошибками|частич|предупрежд|warn/.test(lower)) return "is-warn";
		if (/в очереди|в процессе|обработк|ожидани|pending/.test(lower)) return "is-pending";
		if (/успеш|синхронизировано|готов|completed|success/.test(lower)) return "is-ok";
		return "is-muted";
	}
	function enhanceMainCard(mainWrap) {
		if (!mainWrap) return {
			rowsCount: 0,
			studentName: "",
			recordId: ""
		};
		mainWrap.classList.add(MAIN_CARD_CLASS);
		const tbody = mainWrap.querySelector(":scope > table.detail-view > tbody");
		if (!tbody) return {
			rowsCount: 0,
			studentName: "",
			recordId: ""
		};
		const rows = Array.from(tbody.querySelectorAll(":scope > tr"));
		const half = Math.ceil(rows.length / 2);
		if (tbody.style.getPropertyValue(HALF_ROWS_VAR$1) !== String(half)) tbody.style.setProperty(HALF_ROWS_VAR$1, String(half));
		let studentName = "";
		rows.forEach((tr, idx) => {
			const col = idx < half ? "left" : "right";
			if (tr.dataset.heroSyncCol !== col) tr.dataset.heroSyncCol = col;
			if (idx === 0 || idx === half) tr.dataset.heroSyncFirst = "1";
			else delete tr.dataset.heroSyncFirst;
			if (idx === half - 1 || idx === rows.length - 1) tr.dataset.heroSyncLast = "1";
			else delete tr.dataset.heroSyncLast;
			const th = tr.querySelector(":scope > th");
			const td = tr.querySelector(":scope > td");
			if (!th || !td) return;
			const label = normalizeInline(th.textContent).toLowerCase();
			if (label === "фио" || label === "аты-жөні" || label === "full name") studentName = normalizeInline(td.textContent);
			else if (label.includes("статус синхронизации") || label.includes("sync status")) {
				td.classList.add("hero-sync-cell-status");
				if (!td.querySelector(".hero-sync-status-badge")) {
					const statusEl = Array.from(td.children).find((el) => !el.classList.contains("hero-sync-wrap"));
					if (statusEl) {
						const txt = normalizeInline(statusEl.textContent);
						if (txt) statusEl.classList.add("hero-sync-status-badge", classifyMainSyncStatus(txt));
					} else {
						const textNodes = Array.from(td.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE && normalizeInline(n.textContent));
						if (textNodes.length > 0) {
							const rawText = normalizeInline(textNodes.map((n) => n.textContent).join(" "));
							const badge = document.createElement("span");
							badge.className = `hero-sync-status-badge ${classifyMainSyncStatus(rawText)}`;
							badge.textContent = rawText;
							td.insertBefore(badge, textNodes[0]);
							textNodes.forEach((n) => n.remove());
						}
					}
				}
			} else if (label.includes("статус студента") || label.includes("student status")) {
				td.classList.add("hero-sync-cell-student");
				if (!td.querySelector(".hero-sync-student-badge") && !td.querySelector("a, button, input")) {
					const txt = normalizeInline(td.textContent);
					if (txt) {
						const isActive = /обуча|active|оқид/i.test(txt);
						const badge = document.createElement("span");
						badge.className = `hero-sync-student-badge ${isActive ? "is-active" : "is-muted"}`;
						badge.textContent = txt;
						td.textContent = "";
						td.appendChild(badge);
					}
				}
			}
		});
		const urlId = new URLSearchParams(window.location.search).get("id");
		const h1Text = normalizeInline(document.querySelector(`.${ROOT_CLASS} h1`)?.textContent);
		const recordId = urlId || h1Text || "";
		return {
			rowsCount: rows.length,
			studentName,
			recordId
		};
	}
	function parseTitle(titleEl) {
		const rawTitle = normalizeInline(titleEl?.textContent);
		let title = rawTitle;
		let skipReason = "";
		const parenMatch = title.match(/\(([^()]*)\)\s*$/);
		if (parenMatch) {
			const inner = normalizeInline(parenMatch[1]);
			if (/пропущен|нет данных|skipped|no data/i.test(inner)) {
				skipReason = inner;
				title = normalizeInline(title.slice(0, parenMatch.index));
			}
		}
		title = title.replace(/:\s*$/, "").trim();
		return {
			rawTitle,
			title: title || rawTitle,
			skipReason
		};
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
		const titleEl = wrap.querySelector(".viewTableWrapper--title");
		const { rawTitle, title, skipReason } = parseTitle(titleEl);
		const titleColor = titleEl ? titleEl.style.color || getComputedStyle(titleEl).color : "";
		const table = wrap.querySelector("table.detail-view");
		const trs = table ? Array.from(table.querySelectorAll("tbody > tr, tr")) : [];
		const seen = new Set();
		let errorLines = [];
		let criticalLines = [];
		let createdAt = "";
		let syncedAt = "";
		let creator = "";
		const allRows = [];
		const otherRows = [];
		trs.forEach((tr) => {
			if (seen.has(tr)) return;
			seen.add(tr);
			const th = tr.querySelector("th");
			const td = tr.querySelector("td");
			if (!th && !td) return;
			const key = normalizeInline(th?.textContent);
			const keyLower = key.toLowerCase();
			const valInline = normalizeInline(td?.textContent);
			allRows.push({
				key,
				keyLower,
				value: valInline,
				tdHtml: td ? td.innerHTML : "",
				hasElement: Boolean(td?.querySelector("a, button, span, div")),
				lines: splitErrorLines(td)
			});
			if (/^critical\s*error$|^критическ/i.test(keyLower)) criticalLines = criticalLines.concat(splitErrorLines(td));
			else if (/^error$|^ошибк/i.test(keyLower)) errorLines = errorLines.concat(splitErrorLines(td));
			else if (/создания запроса|created/i.test(keyLower)) createdAt = valInline;
			else if (/синхронизации|synced|updated/i.test(keyLower)) syncedAt = valInline;
			else if (/создатель|creator|автор/i.test(keyLower)) creator = valInline;
			else if (valInline) otherRows.push({
				key,
				td
			});
		});
		let status = FILTER_OK;
		if (criticalLines.length > 0 || isRedColor(titleColor) && allRows.length > 0) status = FILTER_CRITICAL;
		else if (errorLines.length > 0 || isAmberColor(titleColor) && allRows.length > 0) status = FILTER_ERROR;
		else if (allRows.length === 0 || skipReason || /пропущен|нет данных/i.test(rawTitle)) status = FILTER_SKIPPED;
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
			allRows
		};
	}
	function formatMetaLine(section) {
		const parts = [];
		if (section.createdAt && section.syncedAt) {
			if (section.createdAt === section.syncedAt) parts.push(`Синхр.: ${section.syncedAt}`);
			else {
				parts.push(`Запрос: ${section.createdAt}`);
				parts.push(`Синхр.: ${section.syncedAt}`);
			}
		} else if (section.syncedAt) parts.push(`Синхр.: ${section.syncedAt}`);
		else if (section.createdAt) parts.push(`Запрос: ${section.createdAt}`);
		if (section.creator) parts.push(section.creator);
		return parts.join(" · ");
	}
	function formatSingleSectionErrors(section) {
		const lines = [`${section.title}:`];
		section.criticalLines.forEach((line) => {
			lines.push(`  - [Critical] ${line}`);
		});
		section.errorLines.forEach((line) => {
			lines.push(`  - ${line}`);
		});
		return lines.join("\n");
	}
	function formatAllErrors(sections, { studentName, recordId }) {
		const issueSections = sections.filter((s) => s.status === FILTER_CRITICAL || s.status === FILTER_ERROR).sort((a, b) => {
			if (a.status !== b.status) return a.status === FILTER_CRITICAL ? -1 : 1;
			return a.index - b.index;
		});
		const headerParts = [];
		if (studentName) headerParts.push(studentName);
		if (recordId) headerParts.push(`(ID ${recordId})`);
		const lines = [];
		if (headerParts.length > 0) lines.push(`${headerParts.join(" ")}:`);
		issueSections.forEach((section) => {
			lines.push(`• ${section.title}:`);
			section.criticalLines.forEach((line) => {
				lines.push(`  - [Critical] ${line}`);
			});
			section.errorLines.forEach((line) => {
				lines.push(`  - ${line}`);
			});
			if (section.criticalLines.length === 0 && section.errorLines.length === 0) lines.push("  - Ошибка синхронизации (текст ошибки не указан)");
		});
		return lines.join("\n");
	}
	function buildDetailMiniTable(rows) {
		const table = document.createElement("table");
		table.className = "hero-sync-detail-mini";
		const tbody = document.createElement("tbody");
		rows.forEach((row) => {
			const tr = document.createElement("tr");
			const th = document.createElement("th");
			th.textContent = row.key;
			const td = document.createElement("td");
			if (row.value) {
				if (row.hasElement) td.innerHTML = row.tdHtml;
				else if (row.lines.length > 1) row.lines.forEach((line, idx) => {
					if (idx > 0) td.appendChild(document.createElement("br"));
					td.appendChild(document.createTextNode(line));
				});
				else td.textContent = row.value;
			} else {
				td.textContent = "—";
				td.style.opacity = "0.45";
			}
			tr.appendChild(th);
			tr.appendChild(td);
			tbody.appendChild(tr);
		});
		table.appendChild(tbody);
		return table;
	}
	function buildExtraKvTable(otherRows) {
		const table = document.createElement("table");
		table.className = "hero-sync-extra-kv";
		const tbody = document.createElement("tbody");
		otherRows.forEach(({ key, td }) => {
			const tr = document.createElement("tr");
			const th = document.createElement("th");
			th.textContent = key;
			const cell = document.createElement("td");
			if (td) cell.innerHTML = td.innerHTML;
			tr.appendChild(th);
			tr.appendChild(cell);
			tbody.appendChild(tr);
		});
		table.appendChild(tbody);
		return table;
	}
	function createIssueCard(section, state, onToggleExpand) {
		const card = document.createElement("div");
		const isCritical = section.status === FILTER_CRITICAL;
		const isExpanded = state.expandedIds.has(section.id);
		card.className = `hero-sync-issue-card ${isCritical ? "is-critical" : "is-error"} ${isExpanded ? "hero-sync-card-expanded" : "is-collapsed"}`;
		card.dataset.sectionId = section.id;
		card.dataset.status = section.status;
		const head = document.createElement("div");
		head.className = "hero-sync-issue-head";
		const toggleBtn = document.createElement("button");
		toggleBtn.type = "button";
		toggleBtn.className = "hero-sync-issue-toggle";
		toggleBtn.setAttribute("aria-expanded", String(isExpanded));
		const chevron = document.createElement("span");
		chevron.className = "hero-sync-chevron";
		chevron.setAttribute("aria-hidden", "true");
		const titleSpan = document.createElement("span");
		titleSpan.className = "hero-sync-issue-title";
		titleSpan.textContent = section.title;
		titleSpan.title = section.title;
		toggleBtn.append(chevron, titleSpan);
		toggleBtn.addEventListener("click", () => {
			onToggleExpand(section.id);
		});
		const totalErrCount = section.criticalLines.length + section.errorLines.length;
		const badge = document.createElement("span");
		badge.className = `hero-sync-issue-badge ${isCritical ? "is-critical" : "is-error"}`;
		if (isCritical) badge.textContent = totalErrCount > 1 ? `Крит. · ${totalErrCount}` : "Крит. ошибка";
		else badge.textContent = totalErrCount > 1 ? `Ошибок: ${totalErrCount}` : "Ошибка";
		const copyBtn = document.createElement("button");
		copyBtn.type = "button";
		copyBtn.className = "hero-sync-copy-btn";
		copyBtn.textContent = "Копировать";
		copyBtn.title = "Скопировать ошибки этого раздела";
		copyBtn.addEventListener("click", (e) => {
			e.stopPropagation();
			copyTextToClipboard(formatSingleSectionErrors(section)).then(() => flashCopied(copyBtn, "Копировать"));
		});
		head.append(toggleBtn, badge, copyBtn);
		card.appendChild(head);
		const body = document.createElement("div");
		body.className = "hero-sync-issue-body";
		const appendGroup = (lines, typeClass, labelText) => {
			if (lines.length === 0) return;
			const group = document.createElement("div");
			group.className = `hero-sync-err-group ${typeClass}`;
			const label = document.createElement("div");
			label.className = "hero-sync-err-group-label";
			label.textContent = labelText;
			const list = document.createElement("ul");
			list.className = "hero-sync-err-list";
			lines.forEach((line) => {
				const li = document.createElement("li");
				li.className = "hero-sync-err-item";
				li.textContent = line;
				list.appendChild(li);
			});
			group.append(label, list);
			body.appendChild(group);
		};
		appendGroup(section.criticalLines, "is-critical", "Critical Error");
		appendGroup(section.errorLines, "is-error", "Error");
		if (section.otherRows.length > 0) body.appendChild(buildExtraKvTable(section.otherRows));
		card.appendChild(body);
		const metaText = formatMetaLine(section);
		if (metaText) {
			const footer = document.createElement("div");
			footer.className = "hero-sync-issue-footer";
			footer.textContent = metaText;
			card.appendChild(footer);
		}
		return card;
	}
	function createOkCard(section, state, onToggleExpand) {
		const isExpanded = state.expandedIds.has(section.id);
		const card = document.createElement("div");
		card.className = `hero-sync-ok-card ${isExpanded ? "hero-sync-card-expanded" : ""}`;
		card.dataset.sectionId = section.id;
		card.dataset.status = FILTER_OK;
		const head = document.createElement("button");
		head.type = "button";
		head.className = "hero-sync-ok-head";
		head.setAttribute("aria-expanded", String(isExpanded));
		const top = document.createElement("div");
		top.className = "hero-sync-ok-top";
		const chevron = document.createElement("span");
		chevron.className = "hero-sync-chevron";
		chevron.setAttribute("aria-hidden", "true");
		const title = document.createElement("span");
		title.className = "hero-sync-ok-title";
		title.textContent = section.title;
		title.title = section.title;
		const badge = document.createElement("span");
		badge.className = "hero-sync-ok-badge";
		badge.textContent = "ОК";
		top.append(chevron, title, badge);
		head.appendChild(top);
		const metaText = formatMetaLine(section);
		if (metaText) {
			const meta = document.createElement("div");
			meta.className = "hero-sync-ok-meta";
			meta.textContent = metaText;
			meta.title = metaText;
			head.appendChild(meta);
		}
		head.addEventListener("click", () => {
			onToggleExpand(section.id);
		});
		const body = document.createElement("div");
		body.className = "hero-sync-ok-body";
		if (section.allRows.length > 0) body.appendChild(buildDetailMiniTable(section.allRows));
		card.append(head, body);
		return card;
	}
	function createSkippedCard(section) {
		const card = document.createElement("div");
		card.className = "hero-sync-skipped-card";
		card.dataset.sectionId = section.id;
		card.dataset.status = FILTER_SKIPPED;
		card.title = section.skipReason || section.rawTitle;
		const title = document.createElement("span");
		title.className = "hero-sync-skipped-title";
		title.textContent = section.title;
		const badge = document.createElement("span");
		badge.className = "hero-sync-skipped-badge";
		badge.textContent = "Нет данных";
		card.append(title, badge);
		return card;
	}
	function initSyncDataCompact(path) {
		if (!SYNC_PATH_RE.test(path)) return false;
		addStyle(buildStyles$1());
		let compact = isCompactEnabled$1();
		let observer = null;
		let isSelfUpdating = false;
		let rafId = 0;
		const state = {
			activeFilter: FILTER_ALL,
			expandedIds: new Set(),
			initializedIds: new Set(),
			sections: [],
			mainInfo: {
				rowsCount: 0,
				studentName: "",
				recordId: ""
			}
		};
		function getCounts(sections) {
			const counts = {
				total: sections.length,
				critical: 0,
				error: 0,
				ok: 0,
				skipped: 0
			};
			sections.forEach((s) => {
				if (counts[s.status] !== void 0) counts[s.status]++;
			});
			return counts;
		}
		function updateToggleButton(btn) {
			btn.classList.toggle("is-active", compact);
			btn.setAttribute("aria-pressed", String(compact));
			btn.textContent = compact ? "Компактный вид: ВКЛ" : "Компактный вид: ВЫКЛ";
			btn.title = compact ? "Переключить на стандартный вид страницы синхронизации" : "Включить компактный вид страницы синхронизации";
		}
		function applyMode(root) {
			root.classList.toggle(COMPACT_CLASS$1, compact);
			const btn = document.getElementById(BTN_ID$1);
			if (btn) updateToggleButton(btn);
		}
		function ensureToggleButton(root) {
			const topbar = root.querySelector(":scope > .content-page-navigations");
			if (!topbar) return;
			topbar.classList.add(TOPBAR_CLASS);
			let navGroup = topbar.querySelector(":scope > .nav-btn-group");
			if (!navGroup) {
				navGroup = document.createElement("div");
				navGroup.className = "nav-btn-group";
				topbar.appendChild(navGroup);
			}
			let btn = document.getElementById(BTN_ID$1);
			if (btn) {
				updateToggleButton(btn);
				return;
			}
			btn = document.createElement("button");
			btn.type = "button";
			btn.id = BTN_ID$1;
			updateToggleButton(btn);
			btn.addEventListener("click", () => {
				compact = !compact;
				saveCompactEnabled$1(compact);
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
				dashboard = document.createElement("div");
				dashboard.className = DASHBOARD_CLASS;
				mainWrap.after(dashboard);
			}
			const counts = getCounts(state.sections);
			const hasIssues = counts.critical > 0 || counts.error > 0;
			const okSections = state.sections.filter((s) => s.status === FILTER_OK);
			const skippedSections = state.sections.filter((s) => s.status === FILTER_SKIPPED);
			const issueSections = state.sections.filter((s) => s.status === FILTER_CRITICAL || s.status === FILTER_ERROR).sort((a, b) => {
				if (a.status !== b.status) return a.status === FILTER_CRITICAL ? -1 : 1;
				return a.index - b.index;
			});
			if (state.activeFilter !== FILTER_ALL && counts[state.activeFilter] === 0) state.activeFilter = FILTER_ALL;
			const onToggleExpand = (sectionId) => {
				if (state.expandedIds.has(sectionId)) state.expandedIds.delete(sectionId);
				else state.expandedIds.add(sectionId);
				isSelfUpdating = true;
				renderDashboard(root, mainWrap);
				isSelfUpdating = false;
			};
			const fragment = document.createDocumentFragment();
			const summaryBar = document.createElement("div");
			summaryBar.className = "hero-sync-summary-bar";
			const filtersWrap = document.createElement("div");
			filtersWrap.className = "hero-sync-filters";
			[
				{
					key: FILTER_ALL,
					label: "Все",
					count: counts.total,
					always: true
				},
				{
					key: FILTER_CRITICAL,
					label: "Крит. ошибки",
					count: counts.critical,
					always: false
				},
				{
					key: FILTER_ERROR,
					label: "Ошибки",
					count: counts.error,
					always: false
				},
				{
					key: FILTER_OK,
					label: "Успешно",
					count: counts.ok,
					always: false
				},
				{
					key: FILTER_SKIPPED,
					label: "Пропущено",
					count: counts.skipped,
					always: false
				}
			].forEach(({ key, label, count, always }) => {
				if (!always && count === 0) return;
				const chip = document.createElement("button");
				chip.type = "button";
				chip.className = `hero-sync-filter-chip ${state.activeFilter === key ? "is-active" : ""}`;
				chip.dataset.filter = key;
				chip.setAttribute("aria-pressed", String(state.activeFilter === key));
				const lbl = document.createElement("span");
				lbl.textContent = label;
				const cnt = document.createElement("span");
				cnt.className = "hero-sync-chip-count";
				cnt.textContent = String(count);
				chip.append(lbl, cnt);
				chip.addEventListener("click", () => {
					state.activeFilter = key;
					isSelfUpdating = true;
					renderDashboard(root, mainWrap);
					isSelfUpdating = false;
				});
				filtersWrap.appendChild(chip);
			});
			const actionsWrap = document.createElement("div");
			actionsWrap.className = "hero-sync-actions";
			if (hasIssues) {
				const copyAllBtn = document.createElement("button");
				copyAllBtn.type = "button";
				copyAllBtn.id = COPY_ALL_BTN_ID;
				copyAllBtn.className = "hero-sync-action-btn";
				copyAllBtn.textContent = "Копировать все ошибки";
				copyAllBtn.addEventListener("click", () => {
					copyTextToClipboard(formatAllErrors(state.sections, state.mainInfo)).then(() => flashCopied(copyAllBtn, "Копировать все ошибки"));
				});
				actionsWrap.appendChild(copyAllBtn);
			}
			if (okSections.length > 0 || hasIssues) {
				const allExpandable = [...issueSections, ...okSections];
				const hasCollapsed = allExpandable.some((s) => !state.expandedIds.has(s.id));
				const toggleOkBtn = document.createElement("button");
				toggleOkBtn.type = "button";
				toggleOkBtn.id = TOGGLE_OK_BTN_ID;
				toggleOkBtn.className = "hero-sync-action-btn";
				toggleOkBtn.textContent = hasCollapsed ? "Развернуть все" : "Свернуть ОК";
				toggleOkBtn.addEventListener("click", () => {
					if (hasCollapsed) allExpandable.forEach((s) => state.expandedIds.add(s.id));
					else {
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
			const visibleIssues = issueSections.filter((s) => {
				if (state.activeFilter === FILTER_ALL) return true;
				return s.status === state.activeFilter;
			});
			if (visibleIssues.length > 0 || state.activeFilter === FILTER_ALL && !hasIssues) {
				const zone = document.createElement("div");
				zone.className = "hero-sync-zone hero-sync-zone-issues";
				if (!hasIssues && state.activeFilter === FILTER_ALL) {
					const banner = document.createElement("div");
					banner.className = "hero-sync-all-ok-banner";
					banner.textContent = "✓ Ошибок синхронизации не обнаружено";
					zone.appendChild(banner);
				} else {
					const zHead = document.createElement("div");
					zHead.className = "hero-sync-zone-header";
					const zTitle = document.createElement("span");
					zTitle.className = "hero-sync-zone-title";
					zTitle.textContent = "Требуют внимания";
					const zCount = document.createElement("span");
					zCount.className = `hero-sync-zone-count ${counts.critical > 0 ? "is-critical" : "is-warn"}`;
					zCount.textContent = String(visibleIssues.length);
					zHead.append(zTitle, zCount);
					zone.appendChild(zHead);
					const grid = document.createElement("div");
					grid.className = `hero-sync-issues-grid ${visibleIssues.length === 1 ? "is-single" : ""}`;
					visibleIssues.forEach((section) => {
						grid.appendChild(createIssueCard(section, state, onToggleExpand));
					});
					zone.appendChild(grid);
				}
				fragment.appendChild(zone);
			}
			const visibleOk = okSections.filter(() => state.activeFilter === FILTER_ALL || state.activeFilter === FILTER_OK);
			const visibleSkipped = skippedSections.filter(() => state.activeFilter === FILTER_ALL || state.activeFilter === FILTER_SKIPPED);
			if (visibleOk.length > 0 || visibleSkipped.length > 0) {
				const zone = document.createElement("div");
				zone.className = "hero-sync-zone hero-sync-zone-other";
				const zHead = document.createElement("div");
				zHead.className = "hero-sync-zone-header";
				const zTitle = document.createElement("span");
				zTitle.className = "hero-sync-zone-title";
				if (state.activeFilter === FILTER_OK) zTitle.textContent = "Успешно";
				else if (state.activeFilter === FILTER_SKIPPED) zTitle.textContent = "Пропущено";
				else zTitle.textContent = "Остальные разделы";
				const zCount = document.createElement("span");
				zCount.className = "hero-sync-zone-count";
				zCount.textContent = String(visibleOk.length + visibleSkipped.length);
				zHead.append(zTitle, zCount);
				zone.appendChild(zHead);
				if (visibleOk.length > 0) {
					const okGrid = document.createElement("div");
					okGrid.className = "hero-sync-ok-grid";
					visibleOk.forEach((section) => {
						okGrid.appendChild(createOkCard(section, state, onToggleExpand));
					});
					zone.appendChild(okGrid);
				}
				if (visibleSkipped.length > 0) {
					const skipGrid = document.createElement("div");
					skipGrid.className = "hero-sync-skipped-grid";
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
				if (rawContainer) rawContainer.classList.add(RAW_SECTIONS_CLASS);
				else sectionWrappers.forEach((el) => el.classList.add(RAW_SECTIONS_CLASS));
				state.mainInfo = enhanceMainCard(mainWrap);
				state.sections = sectionWrappers.map((wrap, idx) => parseSectionWrapper(wrap, idx));
				state.sections.forEach((s) => {
					if (!state.initializedIds.has(s.id)) {
						state.initializedIds.add(s.id);
						if (s.status === FILTER_CRITICAL || s.status === FILTER_ERROR) state.expandedIds.add(s.id);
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
		waitForElement(".viewTableWrapper table.detail-view", () => {
			const root = findSyncRoot();
			if (!root) return;
			refresh(root);
			if (observer) observer.disconnect();
			observer = new MutationObserver((mutations) => {
				if (isSelfUpdating) return;
				if (mutations.some((m) => {
					return !(m.target instanceof Element ? m.target : m.target.parentElement)?.closest(`.${DASHBOARD_CLASS}`);
				})) scheduleRefresh(root);
			});
			observer.observe(root, {
				childList: true,
				subtree: true
			});
		});
		registerDebugState("syncView", () => ({
			compact,
			activeFilter: state.activeFilter,
			counts: getCounts(state.sections),
			sectionsTotal: state.sections.length,
			mainRowsCount: state.mainInfo.rowsCount,
			pageHeight: document.documentElement.scrollHeight
		}));
		return true;
	}
	function initSyncDataWatcher(path) {
		if (!path.includes("/ru/sync-data/view")) return false;
		const SYNC_CONFIG = {
			INTERVAL_MS: 4e3,
			PENDING_STATUSES: [
				"в очереди",
				"в процессе",
				"обработка",
				"в обработке",
				"ожидание"
			],
			AUTO_RELOAD_ON_CHANGE: true,
			NOTIFY_ON_CHANGE: true
		};
		const watcherState = {
			active: false,
			initialStatus: null,
			lastStatus: null,
			attempts: 0
		};
		registerDebugState("syncWatcher", () => ({ ...watcherState }));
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
			const rows = doc.querySelectorAll("table tr");
			for (const row of rows) {
				const cells = row.querySelectorAll("th, td");
				if (cells.length >= 2 && labelRegex.test(cells[0].textContent.replace(/\s+/g, " ").trim())) return cells[1];
			}
			return null;
		}
		function initSyncWatcher(statusCell) {
			if (!statusCell || statusCell.querySelector(".hero-sync-wrap")) return;
			const normalize = (str) => str.replace(/\s+/g, " ").trim();
			const isPending = (text) => SYNC_CONFIG.PENDING_STATUSES.includes(text.toLowerCase());
			const initialStatus = normalize(statusCell.textContent);
			watcherState.initialStatus = initialStatus;
			watcherState.lastStatus = initialStatus;
			if (!isPending(initialStatus)) return;
			const originalTitle = document.title;
			let isPolling = false;
			let timerId = null;
			let attempts = 0;
			const uiWrap = document.createElement("span");
			uiWrap.className = "hero-sync-wrap";
			const badge = document.createElement("span");
			badge.className = "hero-sync-badge";
			badge.textContent = "⏳ отслеживание...";
			const toggleBtn = document.createElement("button");
			toggleBtn.type = "button";
			toggleBtn.className = "hero-sync-btn";
			toggleBtn.textContent = "Пауза";
			uiWrap.append(badge, toggleBtn);
			statusCell.appendChild(uiWrap);
			function stopPolling(reasonText, isWarn = false) {
				isPolling = false;
				watcherState.active = false;
				clearTimeout(timerId);
				toggleBtn.textContent = "Возобновить";
				badge.classList.toggle("warn", isWarn);
				if (reasonText) badge.textContent = reasonText;
				document.title = originalTitle;
			}
			function startPolling() {
				if (isPolling) return;
				isPolling = true;
				watcherState.active = true;
				badge.classList.remove("warn", "done");
				toggleBtn.textContent = "Пауза";
				document.title = `⏳ ${originalTitle}`;
				checkStatus();
			}
			toggleBtn.addEventListener("click", () => {
				if (isPolling) stopPolling("⏸ на паузе");
				else startPolling();
			});
			async function checkStatus() {
				if (!isPolling) return;
				attempts++;
				watcherState.attempts = attempts;
				badge.textContent = `⏳ проверка #${attempts}...`;
				try {
					const response = await fetch(window.location.href, {
						credentials: "same-origin",
						cache: "no-store"
					});
					if (response.redirected && !response.url.includes("sync-data/view")) {
						stopPolling("⚠️ сессия истекла", true);
						return;
					}
					if (!response.ok) throw new Error(`HTTP ${response.status}`);
					const html = await response.text();
					const doc = new DOMParser().parseFromString(html, "text/html");
					const newStatusCell = getSyncValueCell(doc, /статус синхронизации/i);
					if (!newStatusCell) throw new Error("Ячейка статуса не найдена");
					const newStatus = normalize(newStatusCell.textContent);
					watcherState.lastStatus = newStatus;
					if (newStatus.toLowerCase() !== initialStatus.toLowerCase() && !isPending(newStatus)) {
						isPolling = false;
						watcherState.active = false;
						clearTimeout(timerId);
						document.title = `✅ [${newStatus}] ${originalTitle}`;
						if (SYNC_CONFIG.NOTIFY_ON_CHANGE) notify({
							title: "Синхронизация ЕПВО завершена",
							text: `Запись ${originalTitle.split("|")[0].trim()}: ${newStatus}`,
							timeout: 6e3,
							onclick: () => window.focus()
						});
						if (SYNC_CONFIG.AUTO_RELOAD_ON_CHANGE) {
							badge.classList.remove("warn");
							badge.classList.add("done");
							badge.textContent = `✅ ${newStatus} — обновляю...`;
							window.location.reload();
						} else {
							statusCell.textContent = newStatus;
							const liveDateCell = getSyncValueCell(document, /дата и время синхронизации/i);
							const newDateCell = getSyncValueCell(doc, /дата и время синхронизации/i);
							if (liveDateCell && newDateCell) liveDateCell.textContent = normalize(newDateCell.textContent);
						}
						return;
					}
					badge.classList.remove("warn");
					badge.textContent = `⏳ ${newStatus.toLowerCase()} (проверок: ${attempts})`;
				} catch (err) {
					console.warn("[Hero.Study Sync Watcher]", err);
					badge.classList.add("warn");
					badge.textContent = "⚠️ ошибка сети, повтор...";
				}
				if (isPolling) timerId = setTimeout(checkStatus, SYNC_CONFIG.INTERVAL_MS);
			}
			startPolling();
		}
		waitForElement("table", () => {
			const statusCell = getSyncValueCell(document, /статус синхронизации/i);
			if (statusCell) initSyncWatcher(statusCell);
		});
		return true;
	}
	var STORAGE_KEY = "hero-study-transcript-compact";
	var COMPACT_CLASS = "hero-tr-compact";
	var META_EXPANDED_CLASS = "hero-tr-meta-expanded";
	var ACTION_BAR_CLASS = "hero-tr-action-bar";
	var MAIN_BAR_CLASS = "hero-tr-main-bar";
	var MAIN_HEADER_CLASS = "hero-tr-main-header";
	var EXTRA_TOOLBAR_CLASS = "hero-tr-extra-toolbar";
	var EXTRA_GRID_CLASS = "hero-tr-extra-grid";
	var EXTRA_CARD_CLASS = "hero-tr-extra-card";
	var ACC_BAR_CLASS = "hero-tr-acc-bar";
	var ACC_TOGGLE_CLASS = "hero-tr-acc-toggle";
	var ACC_ADD_CLASS = "hero-tr-acc-add";
	var COUNT_CLASS = "hero-tr-count";
	var HSCROLL_CLASS = "hero-tr-has-hscroll";
	var BTN_ID = "hero-tr-compact-toggle";
	var META_TOGGLE_BTN_ID = "hero-tr-toggle-meta";
	var TOGGLE_ALL_BTN_ID = "hero-tr-toggle-all-extra";
	var HALF_ROWS_VAR = "--hero-tr-half-rows";
	var CONTAINER_W_VAR = "--hero-tr-container-w";
	var STICKY2_LEFT_VAR = "--hero-tr-sticky2-left";
	var TRANSCRIPT_PATH_RE = /^\/(?:ru|kk|en)\/transcript\/(?:view|\d+)(?:\/|$)/i;
	var FAIL_MARK_THRESHOLD = 50;
	var MAIN_COLUMN_SPECS = {
		selection: {
			w: 36,
			fixed: true
		},
		id: {
			w: 56,
			fixed: true
		},
		subject_id: {
			w: 96,
			fixed: true
		},
		semester: {
			w: 108,
			fixed: true
		},
		subject_name: {
			w: 245,
			fixed: false
		},
		mark_pct: {
			w: 80,
			fixed: true
		},
		mark_type: {
			w: 128,
			fixed: true
		},
		gradebook: {
			w: 92,
			fixed: true
		},
		iep: {
			w: 92,
			fixed: true
		},
		user_id: {
			w: 185,
			fixed: false
		},
		created_at: {
			w: 106,
			fixed: true
		},
		updated_at: {
			w: 106,
			fixed: true
		},
		efx: {
			w: 44,
			fixed: true
		}
	};
	var EXTRA_COLUMN_SPECS = {
		selection: {
			w: 36,
			fixed: true
		},
		id: {
			w: 60,
			fixed: true
		},
		practice_id: {
			w: 60,
			fixed: true
		},
		research_work_id: {
			w: 64,
			fixed: true
		},
		subject_id: {
			w: 92,
			fixed: true
		},
		semester: {
			w: 98,
			fixed: true
		},
		subject_name: {
			w: 160,
			fixed: false
		},
		name: {
			w: 160,
			fixed: false
		},
		new_subject_id: {
			w: 220,
			fixed: false
		},
		practice: {
			w: 205,
			fixed: false
		},
		employee_id: {
			w: 190,
			fixed: false
		},
		companies_id: {
			w: 145,
			fixed: false
		},
		university_document_id: {
			w: 160,
			fixed: false
		},
		project_id: {
			w: 145,
			fixed: false
		},
		research_work_theme_id: {
			w: 215,
			fixed: false
		},
		diploma_theme: {
			w: 205,
			fixed: false
		},
		status: {
			w: 108,
			fixed: true
		},
		approve_status: {
			w: 82,
			fixed: true
		},
		rating: {
			w: 60,
			fixed: true
		},
		ects: {
			w: 48,
			fixed: true
		},
		credit_count: {
			w: 62,
			fixed: true
		},
		transfer_id: {
			w: 66,
			fixed: true
		},
		lecture_count: {
			w: 58,
			fixed: true
		},
		laboratory_count: {
			w: 88,
			fixed: true
		},
		practice_count: {
			w: 88,
			fixed: true
		},
		code: {
			w: 56,
			fixed: true
		},
		rating_passed: {
			w: 92,
			fixed: true
		},
		name_transfer: {
			w: 74,
			fixed: true
		},
		type: {
			w: 108,
			fixed: false
		},
		module: {
			w: 135,
			fixed: false
		},
		count_in_calculation: {
			w: 96,
			fixed: true
		},
		semester_number: {
			w: 82,
			fixed: true
		},
		netting_subject_id: {
			w: 155,
			fixed: false
		},
		practice_start: {
			w: 96,
			fixed: true
		},
		practice_end: {
			w: 96,
			fixed: true
		},
		netting_iep_id: {
			w: 96,
			fixed: true
		},
		manual: {
			w: 96,
			fixed: true
		},
		view_module: {
			w: 120,
			fixed: true
		},
		view_module_tpl: {
			w: 135,
			fixed: true
		},
		year_of_study: {
			w: 88,
			fixed: true
		},
		type_control: {
			w: 135,
			fixed: false
		},
		netting_module_id: {
			w: 135,
			fixed: false
		}
	};
	var KNOWN_SORT_MAP = new Map([
		["subject_id", "subject_id"],
		["semester_id", "semester"],
		["mark", "rating"],
		["type", "type"],
		["user_id", "user_id"],
		["created_at", "created_at"],
		["updated_at", "updated_at"],
		["efx", "efx"],
		["name", "name"],
		["rating", "rating"],
		["ects", "ects"],
		["credit_count", "credit_count"],
		["semester_number", "semester_number"],
		["code", "code"],
		["lecture_count", "lecture_count"],
		["laboratory_count", "laboratory_count"],
		["practice_count", "practice_count"],
		["rating_passed", "rating_passed"],
		["practice_start", "practice_start"],
		["practice_end", "practice_end"],
		["diploma_theme", "diploma_theme"],
		["netting_iep_id", "netting_iep_id"],
		["netting_subject_id", "netting_subject_id"],
		["netting_module_id", "netting_module_id"],
		["manual", "manual"],
		["year_of_study", "year_of_study"],
		["type_control", "type_control"],
		["approve_status", "approve_status"],
		["transfer_id", "transfer_id"],
		["name_transfer", "name_transfer"],
		["new_subject_id", "new_subject_id"],
		["practice_id", "practice_id"],
		["employee_id", "employee_id"],
		["companies_id", "companies_id"],
		["university_document_id", "university_document_id"],
		["research_work_id", "research_work_id"],
		["project_id", "project_id"],
		["research_work_theme_id", "research_work_theme_id"],
		["count_in_calculation", "count_in_calculation"],
		["transcript_subject_module_id", "module"]
	]);
	function buildWidthRule(scope, col, spec) {
		const px = `${spec.w}px`;
		return `
${scope} [data-hero-col="${col}"] {
    width: ${px} !important;
    min-width: ${px} !important;${spec.fixed ? `\n    max-width: ${px} !important;` : ""}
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
		return rules.join("\n");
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
			return localStorage.getItem(STORAGE_KEY) !== "0";
		} catch (_) {
			return true;
		}
	}
	function saveCompactEnabled(enabled) {
		try {
			localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
		} catch (_) {}
	}
	function dispatchResizeSync() {
		window.dispatchEvent(new Event("resize"));
		requestAnimationFrame(() => {
			window.dispatchEvent(new Event("resize"));
		});
	}
	function findMainTranscriptView() {
		const views = Array.from(document.querySelectorAll(".page-content--wrapper > .transcript-view"));
		return views.find((el) => el.querySelector("table.detail-view, #model-gridtranscript")) || views[1] || null;
	}
	function isElementVisible(el) {
		if (!el) return false;
		return el.style.display !== "none" && getComputedStyle(el).display !== "none";
	}
	function getGridCount(wrapEl) {
		if (!wrapEl) return 0;
		if (!!wrapEl.querySelector("tbody td .empty, tbody .no-information-table-grid")) return 0;
		const infoCountEl = wrapEl.querySelector(".gridView--info i");
		if (infoCountEl) {
			const parsed = parseInt((infoCountEl.textContent || "").replace(/\D+/g, ""), 10);
			if (Number.isFinite(parsed)) return parsed;
		}
		return wrapEl.querySelectorAll("table:not(.fixed) tbody tr").length;
	}
	function detectColumnKey(th, sampleTd) {
		if (th?.querySelector("input[name=\"selection_all\"], input[type=\"checkbox\"].select-on-check-all") || sampleTd?.querySelector("input[name=\"selection[]\"], input[type=\"checkbox\"]")) return "selection";
		const sortAttr = th?.querySelector("a[data-sort]")?.getAttribute("data-sort")?.trim() || "";
		const text = (th?.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
		if (text === "id") {
			if (sortAttr === "practice_id") return "practice_id";
			if (sortAttr === "research_work_id") return "research_work_id";
			return "id";
		}
		if (text === "id дисциплины") return "subject_id";
		if (text === "семестр") return "semester";
		if (text === "дисциплина") return "subject_name";
		if (text === "дисциплина вне учебного плана") return "new_subject_id";
		if (text === "дисциплина пересдачи") return "netting_subject_id";
		if (text === "оценка(%)" || text === "оценка (%)") return "mark_pct";
		if (text === "оценка" || text === "итоговая оценка") return "rating";
		if (text === "дополнительный тип оценки") return "mark_type";
		if (text === "журнал") return "gradebook";
		if (text === "иупы") return "iep";
		if (text === "выставил") return "user_id";
		if (text === "создано в") return "created_at";
		if (text === "обновлено в") return "updated_at";
		if (text === "fx") return "efx";
		if (text === "название" || text === "name") return "name";
		if (text === "тип") return "type";
		if (text === "модуль") return "module";
		if (text.includes("учитывать в расчетах") || text.includes("учитывать в расчётах")) return "count_in_calculation";
		if (text === "ects") return "ects";
		if (text === "количество кредитов" || text === "кредиты kz") return "credit_count";
		if (text === "semester number" || text === "номер семестра") return "semester_number";
		if (text === "код" || text === "шифр") return "code";
		if (text === "количество лекций" || text === "к-во лекций") return "lecture_count";
		if (text === "количество лабораторных" || text === "к-во лабораторных") return "laboratory_count";
		if (text === "количество практических" || text === "к-во практических") return "practice_count";
		if (text === "форма оценивания" || text === "форма итоговой оценки") return "rating_passed";
		if (text === "начало практики") return "practice_start";
		if (text === "конец практики") return "practice_end";
		if (text === "тема дипломной работы") return "diploma_theme";
		if (text === "иуп пересдачи") return "netting_iep_id";
		if (text.startsWith("изменено вручную")) return "manual";
		if (text === "посмотреть модуль") return "view_module";
		if (text === "посмотреть шаблон модуля") return "view_module_tpl";
		if (text === "год обучения") return "year_of_study";
		if (text.startsWith("свойство итоговых")) return "type_control";
		if (text === "модуль перезачета" || text === "модуль перезачёта") return "netting_module_id";
		if (text === "статус изучения") return "status";
		if (text === "включить в трансфер") return "approve_status";
		if (text === "id трансфера") return "transfer_id";
		if (text === "источник имени") return "name_transfer";
		if (text === "практика") return "practice";
		if (text === "руководитель") return "employee_id";
		if (text === "компания") return "companies_id";
		if (text === "направление на практику") return "university_document_id";
		if (text === "проект") return "project_id";
		if (text === "тема") return "research_work_theme_id";
		if (sortAttr && KNOWN_SORT_MAP.has(sortAttr)) return KNOWN_SORT_MAP.get(sortAttr);
		return "other";
	}
	function buildColumnMap(mainTable) {
		const headRow = mainTable.querySelector("thead tr:first-child");
		if (!headRow) return [];
		const ths = Array.from(headRow.children);
		const sampleRow = mainTable.querySelector("tbody tr");
		const sampleTds = sampleRow ? Array.from(sampleRow.children) : [];
		return ths.map((th, i) => detectColumnKey(th, sampleTds[i]));
	}
	function tagTableCells(table, columnMap, sticky2Idx, isMainBody) {
		let changed = false;
		table.querySelectorAll("thead tr, tbody tr").forEach((tr) => {
			const children = Array.from(tr.children);
			if (children.length === 1 && (children[0].querySelector(".empty") || children[0].classList.contains("no-information-table-grid"))) return;
			const inBody = tr.parentElement?.tagName === "TBODY";
			children.forEach((cell, i) => {
				const colKey = columnMap[i];
				if (!colKey) return;
				if (cell.dataset.heroCol !== colKey) {
					cell.dataset.heroCol = colKey;
					changed = true;
				}
				if (sticky2Idx !== -1 && i === sticky2Idx) {
					if (cell.dataset.heroSticky2 !== "1") {
						cell.dataset.heroSticky2 = "1";
						changed = true;
					}
				} else if (cell.dataset.heroSticky2) {
					delete cell.dataset.heroSticky2;
					changed = true;
				}
				if (!isMainBody || !inBody) return;
				if (colKey === "mark_pct" || colKey === "rating") {
					const raw = (cell.textContent || "").replace(/\s+/g, " ").trim();
					const parsed = raw !== "" && /^-?\d+(?:[.,]\d+)?$/.test(raw) ? Number(raw.replace(",", ".")) : NaN;
					if (Number.isFinite(parsed) && parsed < FAIL_MARK_THRESHOLD) {
						if (cell.dataset.heroFail !== "1") {
							cell.dataset.heroFail = "1";
							cell.title = "Оценка ниже 50%";
							changed = true;
						}
					} else if (cell.dataset.heroFail) {
						delete cell.dataset.heroFail;
						if (cell.title === "Оценка ниже 50%") cell.removeAttribute("title");
						changed = true;
					}
				} else if (colKey === "efx") {
					const raw = (cell.textContent || "").trim();
					const num = raw !== "" && /^\d+$/.test(raw) ? Number(raw) : NaN;
					if (num === 0) {
						if (cell.dataset.heroZero !== "1") {
							cell.dataset.heroZero = "1";
							delete cell.dataset.heroFxNonzero;
							changed = true;
						}
					} else if (Number.isFinite(num) && num > 0) {
						if (cell.dataset.heroFxNonzero !== "1") {
							cell.dataset.heroFxNonzero = "1";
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
			if (container.style.getPropertyValue(CONTAINER_W_VAR) !== px) container.style.setProperty(CONTAINER_W_VAR, px);
		}
	}
	function enhanceDetailCard(view) {
		const tbody = view.querySelector(":scope > .viewTableWrapper > table.detail-view > tbody");
		if (!tbody) return {
			rowsCount: 0,
			halfRows: 0
		};
		const rows = Array.from(tbody.querySelectorAll(":scope > tr"));
		const half = Math.ceil(rows.length / 2);
		if (tbody.style.getPropertyValue(HALF_ROWS_VAR) !== String(half)) tbody.style.setProperty(HALF_ROWS_VAR, String(half));
		rows.forEach((tr, idx) => {
			const col = idx < half ? "left" : "right";
			if (tr.dataset.heroTrCol !== col) tr.dataset.heroTrCol = col;
			if (idx === 0 || idx === half) {
				if (tr.dataset.heroTrFirst !== "1") tr.dataset.heroTrFirst = "1";
			} else if (tr.dataset.heroTrFirst) delete tr.dataset.heroTrFirst;
			if (idx === half - 1 || idx === rows.length - 1) {
				if (tr.dataset.heroTrLast !== "1") tr.dataset.heroTrLast = "1";
			} else if (tr.dataset.heroTrLast) delete tr.dataset.heroTrLast;
			const th = tr.querySelector(":scope > th");
			const td = tr.querySelector(":scope > td");
			if (!th || !td) return;
			const label = (th.textContent || "").replace(/\s+/g, " ").trim().toLowerCase();
			const rawText = (td.textContent || "").replace(/\s+/g, " ").trim();
			const lowerText = rawText.toLowerCase();
			if (label === "gpa") td.classList.add("hero-tr-cell-gpa");
			else if (label.includes("красный диплом")) {
				td.classList.add("hero-tr-cell-honors");
				if (!td.querySelector(".hero-tr-honors-badge") && !td.querySelector("a, input, button")) {
					const badge = document.createElement("span");
					badge.className = `hero-tr-honors-badge ${lowerText === "нет" || lowerText === "жоқ" || lowerText === "no" || lowerText === "" || lowerText === "-" ? "is-no" : "is-yes"}`;
					badge.textContent = rawText;
					td.textContent = "";
					td.appendChild(badge);
				}
			}
		});
		return {
			rowsCount: rows.length,
			halfRows: half
		};
	}
	function enhanceMainTable(view, metaState) {
		const gridEl = view.querySelector("#model-gridtranscript");
		if (!gridEl) return false;
		const wrap = gridEl.closest(".viewTableWrapper");
		const mainBar = wrap?.previousElementSibling;
		const count = getGridCount(wrap);
		if (mainBar && mainBar.classList.contains("content-page-navigations")) {
			mainBar.classList.add(MAIN_BAR_CLASS);
			let header = mainBar.querySelector(`.${MAIN_HEADER_CLASS}`);
			if (!header) {
				header = document.createElement("div");
				header.className = MAIN_HEADER_CLASS;
				const title = document.createElement("span");
				title.className = "hero-tr-main-title";
				title.textContent = "Оценки транскрипта";
				const badge = document.createElement("span");
				badge.className = COUNT_CLASS;
				header.appendChild(title);
				header.appendChild(badge);
				mainBar.prepend(header);
			}
			const badge = header.querySelector(`.${COUNT_CLASS}`);
			if (badge) {
				const nextText = String(count);
				if (badge.textContent !== nextText) badge.textContent = nextText;
				badge.classList.toggle("is-filled", count > 0);
				badge.classList.toggle("is-empty", count === 0);
			}
			let metaBtn = document.getElementById(META_TOGGLE_BTN_ID);
			if (!metaBtn) {
				metaBtn = document.createElement("button");
				metaBtn.type = "button";
				metaBtn.id = META_TOGGLE_BTN_ID;
				metaBtn.addEventListener("click", () => {
					metaState.onToggle();
				});
				header.appendChild(metaBtn);
			}
			metaState.updateButton(metaBtn);
		}
		const container = gridEl.querySelector(".container-table");
		const mainTable = gridEl.querySelector(".container-table table:not(.fixed)");
		if (!mainTable) return false;
		const columnMap = buildColumnMap(mainTable);
		let changed = tagTableCells(mainTable, columnMap, -1, true);
		const fixedTable = gridEl.querySelector(".container-table table.fixed");
		if (fixedTable && tagTableCells(fixedTable, columnMap, -1, false)) changed = true;
		syncContainerWidth(container);
		return changed;
	}
	function updateStickyOffsetsForExtraCard(card) {
		const container = card.querySelector(".container-table");
		const mainTable = card.querySelector(".container-table table:not(.fixed)");
		if (!container || !mainTable) return false;
		let changed = false;
		const hasHScroll = container.clientWidth > 0 && container.scrollWidth > container.clientWidth + 2;
		if (hasHScroll !== container.classList.contains(HSCROLL_CLASS)) {
			container.classList.toggle(HSCROLL_CLASS, hasHScroll);
			changed = true;
		}
		const headRow = mainTable.querySelector("thead tr:first-child");
		if (!headRow) return changed;
		const selIdx = buildColumnMap(mainTable).indexOf("selection");
		const sticky2Left = selIdx !== -1 && isElementVisible(headRow.children[selIdx]) ? `${EXTRA_COLUMN_SPECS.selection.w}px` : "0px";
		if (container.style.getPropertyValue(STICKY2_LEFT_VAR) !== sticky2Left) {
			container.style.setProperty(STICKY2_LEFT_VAR, sticky2Left);
			changed = true;
		}
		return changed;
	}
	function findSticky2Index(columnMap, headRow) {
		for (const key of [
			"subject_id",
			"name",
			"subject_name",
			"practice",
			"new_subject_id"
		]) {
			const idx = columnMap.indexOf(key);
			if (idx !== -1 && isElementVisible(headRow?.children[idx])) return idx;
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
			const hasCollapsed = cards.some((c) => c.el.dataset.heroExpanded !== "1");
			btn.textContent = hasCollapsed ? "Развернуть все" : "Свернуть пустые";
			btn.dataset.heroMode = hasCollapsed ? "expand" : "collapse";
		}
	}
	function syncAllContainers(view) {
		view.querySelectorAll(".container-table").forEach((container) => {
			syncContainerWidth(container);
		});
		view.querySelectorAll(`.${EXTRA_CARD_CLASS}`).forEach((card) => {
			updateStickyOffsetsForExtraCard(card);
		});
	}
	function enhanceExtraSections(view) {
		let grid = view.querySelector(`:scope > .${EXTRA_GRID_CLASS}`);
		if (!grid) {
			const mainGridWrap = view.querySelector("#model-gridtranscript")?.closest(".viewTableWrapper");
			const directChildren = Array.from(view.children);
			const startIdx = mainGridWrap ? directChildren.indexOf(mainGridWrap) + 1 : 0;
			const pairs = [];
			for (let i = startIdx; i < directChildren.length; i++) {
				const cur = directChildren[i];
				const next = directChildren[i + 1];
				if (cur?.classList.contains("content-page-navigations") && cur.querySelector("h3") && next?.classList.contains("viewTableWrapper") && next.querySelector("[id^=\"model-grid\"]")) {
					pairs.push({
						navBar: cur,
						wrap: next
					});
					i++;
				}
			}
			if (pairs.length === 0) return {
				sections: [],
				changed: false
			};
			const toolbar = document.createElement("div");
			toolbar.className = EXTRA_TOOLBAR_CLASS;
			toolbar.innerHTML = `
            <div class="hero-tr-extra-meta">
                <span class="hero-tr-extra-title">Дополнительные разделы</span>
                <span class="hero-tr-extra-summary"></span>
            </div>
            <button type="button" id="${TOGGLE_ALL_BTN_ID}">Развернуть все</button>
        `;
			grid = document.createElement("div");
			grid.className = EXTRA_GRID_CLASS;
			view.insertBefore(toolbar, pairs[0].navBar);
			view.insertBefore(grid, pairs[0].navBar);
			pairs.forEach(({ navBar, wrap }) => {
				const card = document.createElement("div");
				card.className = EXTRA_CARD_CLASS;
				const gridId = wrap.querySelector("[id^=\"model-grid\"]")?.id || "";
				if (gridId) card.dataset.heroGridId = gridId;
				card.appendChild(navBar);
				card.appendChild(wrap);
				grid.appendChild(card);
			});
		}
		const cards = Array.from(grid.querySelectorAll(`:scope > .${EXTRA_CARD_CLASS}`)).map((el) => ({
			el,
			navBar: el.querySelector(":scope > .content-page-navigations"),
			wrap: el.querySelector(":scope > .viewTableWrapper")
		}));
		let changed = false;
		cards.forEach((cardObj) => {
			const { el, navBar, wrap } = cardObj;
			const count = getGridCount(wrap);
			const titleText = (navBar?.querySelector("h3")?.textContent || el.dataset.heroGridId || "").replace(/\s+/g, " ").trim();
			const addLink = navBar?.querySelector("a.create-btn.add");
			let accBar = el.querySelector(`:scope > .${ACC_BAR_CLASS}`);
			if (!accBar) {
				accBar = document.createElement("div");
				accBar.className = ACC_BAR_CLASS;
				const toggleBtn = document.createElement("button");
				toggleBtn.type = "button";
				toggleBtn.className = ACC_TOGGLE_CLASS;
				const chevron = document.createElement("span");
				chevron.className = "hero-tr-acc-chevron";
				chevron.setAttribute("aria-hidden", "true");
				chevron.textContent = "▸";
				const titleSpan = document.createElement("span");
				titleSpan.className = "hero-tr-acc-title";
				titleSpan.textContent = titleText;
				const countSpan = document.createElement("span");
				countSpan.className = COUNT_CLASS;
				toggleBtn.appendChild(chevron);
				toggleBtn.appendChild(titleSpan);
				toggleBtn.appendChild(countSpan);
				toggleBtn.addEventListener("click", () => {
					const nextExpanded = el.dataset.heroExpanded === "1" ? "0" : "1";
					el.dataset.heroExpanded = nextExpanded;
					el.dataset.heroUserToggled = "1";
					toggleBtn.setAttribute("aria-expanded", String(nextExpanded === "1"));
					updateExtraToolbar(view, cards);
					requestAnimationFrame(() => {
						syncAllContainers(view);
						dispatchResizeSync();
					});
				});
				accBar.appendChild(toggleBtn);
				if (addLink) {
					const addText = (addLink.textContent || "Добавить").replace(/\s+/g, " ").trim();
					const quickAdd = document.createElement("a");
					quickAdd.className = ACC_ADD_CLASS;
					quickAdd.href = addLink.getAttribute("href") || "#";
					quickAdd.title = addText;
					quickAdd.setAttribute("aria-label", addText);
					const plusSpan = document.createElement("span");
					plusSpan.textContent = "+";
					const labelSpan = document.createElement("span");
					labelSpan.className = "hero-tr-acc-add-label";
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
				countSpan.classList.toggle("is-filled", count > 0);
				countSpan.classList.toggle("is-empty", count === 0);
			}
			if (el.dataset.heroUserToggled !== "1") {
				const autoExpanded = count > 0 ? "1" : "0";
				if (el.dataset.heroExpanded !== autoExpanded) {
					el.dataset.heroExpanded = autoExpanded;
					changed = true;
				}
			}
			const toggleBtn = accBar.querySelector(`.${ACC_TOGGLE_CLASS}`);
			if (toggleBtn) toggleBtn.setAttribute("aria-expanded", String(el.dataset.heroExpanded === "1"));
			const mainTable = wrap?.querySelector(".container-table table:not(.fixed)");
			if (mainTable) {
				const columnMap = buildColumnMap(mainTable);
				const sticky2Idx = findSticky2Index(columnMap, mainTable.querySelector("thead tr:first-child"));
				if (tagTableCells(mainTable, columnMap, sticky2Idx, true)) changed = true;
				const fixedTable = wrap.querySelector(".container-table table.fixed");
				if (fixedTable && tagTableCells(fixedTable, columnMap, sticky2Idx, false)) changed = true;
				syncContainerWidth(wrap.querySelector(".container-table"));
				if (updateStickyOffsetsForExtraCard(el)) changed = true;
			}
		});
		const toggleAllBtn = document.getElementById(TOGGLE_ALL_BTN_ID);
		if (toggleAllBtn && !toggleAllBtn.dataset.heroBound) {
			toggleAllBtn.dataset.heroBound = "1";
			toggleAllBtn.addEventListener("click", () => {
				const expand = toggleAllBtn.dataset.heroMode !== "collapse";
				cards.forEach(({ el, wrap }) => {
					const count = getGridCount(wrap);
					const next = expand || count > 0 ? "1" : "0";
					el.dataset.heroExpanded = next;
					el.dataset.heroUserToggled = "1";
					const btn = el.querySelector(`.${ACC_TOGGLE_CLASS}`);
					if (btn) btn.setAttribute("aria-expanded", String(next === "1"));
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
				gridId: el.dataset.heroGridId || "",
				count: getGridCount(wrap),
				expanded: el.dataset.heroExpanded === "1"
			})),
			changed
		};
	}
	function initTranscriptCompact(path) {
		if (!TRANSCRIPT_PATH_RE.test(path)) return false;
		addStyle(buildStyles());
		let compact = isCompactEnabled();
		let metaExpanded = false;
		let observer = null;
		let rafId = 0;
		let lastDetailInfo = {
			rowsCount: 0,
			halfRows: 0
		};
		let lastExtraSections = [];
		function updateMetaButton(btn) {
			if (!btn) return;
			btn.classList.toggle("is-active", metaExpanded);
			btn.setAttribute("aria-expanded", String(metaExpanded));
			btn.textContent = metaExpanded ? "▾ Выставил / Даты" : "▸ Выставил / Даты";
			btn.title = metaExpanded ? "Свернуть столбцы «Выставил», «Создано в», «Обновлено в»" : "Показать столбцы «Выставил», «Создано в», «Обновлено в»";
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
			}
		};
		function updateToggleButton(btn) {
			btn.classList.toggle("is-active", compact);
			btn.setAttribute("aria-pressed", String(compact));
			btn.textContent = compact ? "Компактный вид: ВКЛ" : "Компактный вид: ВЫКЛ";
			btn.title = compact ? "Переключить на стандартный вид транскрипта" : "Включить компактный вид транскрипта";
		}
		function applyMode(view) {
			view.classList.toggle(COMPACT_CLASS, compact);
			const btn = document.getElementById(BTN_ID);
			if (btn) updateToggleButton(btn);
		}
		function ensureToggleButton(view) {
			const actionBar = view.querySelector(".content-page-navigations .action-select-wrapper")?.closest(".content-page-navigations");
			if (!actionBar) return;
			actionBar.classList.add(ACTION_BAR_CLASS);
			let btn = document.getElementById(BTN_ID);
			if (btn) {
				updateToggleButton(btn);
				return;
			}
			btn = document.createElement("button");
			btn.id = BTN_ID;
			btn.type = "button";
			updateToggleButton(btn);
			btn.addEventListener("click", () => {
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
			if (mainChanged || extraResult.changed || forceSync) dispatchResizeSync();
		}
		function scheduleRefresh(view) {
			if (rafId) return;
			rafId = requestAnimationFrame(() => {
				rafId = 0;
				refresh(view, false);
			});
		}
		waitForElement(".transcript-view table.detail-view", () => {
			const view = findMainTranscriptView();
			if (!view) return;
			refresh(view, true);
			window.addEventListener("resize", () => {
				syncAllContainers(view);
			});
			if (observer) observer.disconnect();
			observer = new MutationObserver(() => {
				scheduleRefresh(view);
			});
			observer.observe(view, {
				childList: true,
				subtree: true
			});
		});
		registerDebugState("transcriptView", () => {
			const view = findMainTranscriptView();
			const detailWrap = view?.querySelector(":scope > .viewTableWrapper");
			const mainCont = view?.querySelector("#model-gridtranscript .container-table");
			return {
				compact,
				metaExpanded,
				detailHeight: detailWrap ? Math.round(detailWrap.getBoundingClientRect().height) : null,
				detailRowsCount: lastDetailInfo.rowsCount,
				detailHalfRows: lastDetailInfo.halfRows,
				mainGridScrollWidth: mainCont ? mainCont.scrollWidth : null,
				mainGridClientWidth: mainCont ? mainCont.clientWidth : null,
				extraSections: lastExtraSections
			};
		});
		return true;
	}
	function initTranscriptButtons(path) {
		if (!path.includes("/ru/transcript/")) return false;
		const semesterMap = {
			"Весенний 2021": 98,
			"Осенний 2021": 99,
			"Осенний 2022": 101,
			"Весенний 2023": 102,
			"Осенний 2023": 103,
			"Осенний 2024": 105,
			"Весенний 2025": 106,
			"Осенний 2025": 107,
			"Летний 2022": 109,
			"Весенний 2026": 112,
			"Осенний 2026": 113,
			"Весенний 2027": 114,
			"Летний 2023": 115,
			"Осенний 2027": 116,
			"Весенний 2028": 117,
			"Летний 2024": 118,
			"Осенний 2028": 119,
			"Весенний 2029": 120,
			"Летний 2025": 123,
			"Осенний 2029": 125
		};
		function injectTranscriptButtons() {
			document.querySelectorAll("table").forEach((table) => {
				const headers = Array.from(table.querySelectorAll("thead th, thead td"));
				const idIndex = headers.findIndex((h) => h.textContent.toUpperCase().includes("ID ДИСЦИПЛИНЫ"));
				const semIndex = headers.findIndex((h) => h.textContent.toUpperCase().includes("СЕМЕСТР"));
				if (idIndex === -1 || semIndex === -1) return;
				table.querySelectorAll("tbody tr").forEach((row) => {
					const cells = row.querySelectorAll("td");
					if (cells.length > Math.max(idIndex, semIndex)) {
						const idCell = cells[idIndex];
						const semCell = cells[semIndex];
						if (idCell && semCell && !idCell.querySelector(".hero-transcript-fast-btn")) {
							const subjectId = idCell.textContent.replace(/\D/g, "");
							const semesterName = semCell.textContent.replace(/\s+/g, " ").trim();
							if (subjectId && semesterMap[semesterName]) {
								const link = `/ru/load/draw-learner-all?semester_id=${semesterMap[semesterName]}&subject_id=${subjectId}&page=1&per-page=10`;
								const btn = document.createElement("a");
								btn.href = link;
								btn.target = "_blank";
								btn.innerHTML = "📝";
								btn.className = "hero-transcript-fast-btn";
								btn.title = "Перейти к массовой регистрации";
								btn.style.cssText = `
                                margin-left: 8px;
                                text-decoration: none;
                                font-size: 16px;
                                cursor: pointer;
                                transition: transform 0.2s ease;
                                display: inline-block;
                                vertical-align: middle;
                            `;
								btn.onmouseenter = () => btn.style.transform = "scale(1.2)";
								btn.onmouseleave = () => btn.style.transform = "scale(1)";
								idCell.style.whiteSpace = "nowrap";
								idCell.appendChild(btn);
							}
						}
					}
				});
			});
		}
		setInterval(injectTranscriptButtons, 1500);
		return true;
	}
	function onDomReady(fn) {
		if (document.readyState === "loading") {
			document.addEventListener("DOMContentLoaded", fn, { once: true });
			return;
		}
		fn();
	}
	var activeFeatures = [];
	var path = window.location.pathname;
	if (initDarkMode(path)) activeFeatures.push("dark-mode");
	onDomReady(() => {
		if (initDiplomPrint()) activeFeatures.push("diplom-print");
		activeFeatures.push(...initNavigation(path));
		if (initFastRatings(path)) activeFeatures.push("fast-ratings");
		if (initTranscriptButtons(path)) activeFeatures.push("transcript");
		if (initSyncDataWatcher(path)) activeFeatures.push("sync-watcher");
		if (initSyncDataCompact(path)) activeFeatures.push("sync-view");
		if (initGradebookCompact(path)) activeFeatures.push("gradebook");
		if (initIupCompact(path)) activeFeatures.push("iup-view");
		if (initTranscriptCompact(path)) activeFeatures.push("transcript-view");
		initDebugBridge("1.15.0", activeFeatures);
	});
})();
