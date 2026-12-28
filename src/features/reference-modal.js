import { registerDebugState } from '../utils/debug.js';
import { addStyle } from '../utils/gm.js';

const BACKDROP_ID = 'hero-ref-modal-backdrop';
const COMPANY_STORAGE_KEY = 'hero-study-ref-company-id';

const optionsCache = new Map();
let stylesInjected = false;
let debugRegistered = false;
let lastState = {
    open: false,
    loading: false,
    companiesCount: 0,
    templatesCount: 0,
    learnerId: null,
    formAction: null,
};

function buildStyles() {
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
        return localStorage.getItem(COMPANY_STORAGE_KEY) || '';
    } catch (_) {
        return '';
    }
}

function saveCompanyId(value) {
    try {
        if (value) {
            localStorage.setItem(COMPANY_STORAGE_KEY, value);
        }
    } catch (_) {
        // Игнорируем ошибку доступа к localStorage
    }
}

function getFreshCsrf(fallbackParam, fallbackToken) {
    const param =
        document.querySelector('meta[name="csrf-param"]')?.getAttribute('content') ||
        fallbackParam ||
        '_csrf-backend';
    const token =
        document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ||
        fallbackToken ||
        '';
    return { param, token };
}

function extractOptions(selectEl) {
    if (!selectEl) return [];
    const seen = new Set();
    const list = [];
    Array.from(selectEl.querySelectorAll('option')).forEach((opt) => {
        const value = (opt.value || '').trim();
        if (!value || seen.has(value)) return;
        seen.add(value);
        list.push({
            value,
            label: (opt.textContent || '').replace(/\s+/g, ' ').trim(),
        });
    });
    return list;
}

async function fetchReferenceOptions(lang) {
    if (optionsCache.has(lang)) {
        return optionsCache.get(lang);
    }

    const promise = (async () => {
        const url = `/${lang}/reference/index`;
        const response = await fetch(url, { credentials: 'same-origin' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }
        const html = await response.text();
        const doc = new DOMParser().parseFromString(html, 'text/html');
        const form = doc.querySelector('#contingentForm') || doc.querySelector('form[action*="/reference/preview"]');
        const companySelect = form?.querySelector('#company_id, select[name="company_id"]') || doc.querySelector('#company_id');
        const templateSelect =
            form?.querySelector('#document_template_id, select[name="document_template_id"]') ||
            doc.querySelector('#document_template_id');

        const companies = extractOptions(companySelect);
        const templates = extractOptions(templateSelect);

        if (templates.length === 0) {
            throw new Error('Не найден список шаблонов справок');
        }

        const formCsrfInput = form?.querySelector('input[type="hidden"][name*="csrf"]');
        const csrfParam = formCsrfInput?.getAttribute('name') || '_csrf-backend';
        const csrfToken = formCsrfInput?.getAttribute('value') || '';
        const action = form?.getAttribute('action') || `/${lang}/reference/preview`;

        return {
            action,
            csrfParam,
            csrfToken,
            companies,
            templates,
        };
    })().catch((err) => {
        optionsCache.delete(lang);
        throw err;
    });

    optionsCache.set(lang, promise);
    return promise;
}

function populateSelect(selectEl, placeholder, items, selectedValue) {
    selectEl.innerHTML = '';
    const phOpt = document.createElement('option');
    phOpt.value = '';
    phOpt.textContent = placeholder;
    selectEl.appendChild(phOpt);

    items.forEach(({ value, label }) => {
        const opt = document.createElement('option');
        opt.value = value;
        opt.textContent = label;
        if (selectedValue && value === selectedValue) {
            opt.selected = true;
        }
        selectEl.appendChild(opt);
    });
}

function ensureModalElements() {
    let backdrop = document.getElementById(BACKDROP_ID);
    if (backdrop) return backdrop;

    backdrop = document.createElement('div');
    backdrop.id = BACKDROP_ID;
    backdrop.className = 'hero-ref-modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-labelledby', 'hero-ref-modal-title');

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
        backdrop.classList.remove('is-open');
        lastState.open = false;
    };

    backdrop.querySelector('.hero-ref-modal-close')?.addEventListener('click', closeModal);
    backdrop.querySelector('#hero-ref-cancel')?.addEventListener('click', closeModal);
    backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && backdrop.classList.contains('is-open')) {
            closeModal();
        }
    });

    const templateSelect = backdrop.querySelector('#hero-ref-template');
    const templateError = backdrop.querySelector('#hero-ref-template-error');
    const form = backdrop.querySelector('#hero-ref-form');
    const companySelect = backdrop.querySelector('#hero-ref-company');
    const csrfInput = backdrop.querySelector('#hero-ref-csrf');

    const clearTemplateError = () => {
        templateSelect?.classList.remove('is-invalid');
        templateError?.classList.remove('is-visible');
    };

    templateSelect?.addEventListener('change', clearTemplateError);

    form?.addEventListener('submit', (event) => {
        const templateVal = (templateSelect?.value || '').trim();
        if (!templateVal) {
            event.preventDefault();
            templateSelect?.classList.add('is-invalid');
            templateError?.classList.add('is-visible');
            templateSelect?.focus();
            return;
        }

        clearTemplateError();
        const fallbackParam = csrfInput?.getAttribute('name') || '_csrf-backend';
        const fallbackToken = csrfInput?.value || '';
        const fresh = getFreshCsrf(fallbackParam, fallbackToken);
        if (csrfInput) {
            csrfInput.name = fresh.param;
            csrfInput.value = fresh.token;
        }

        saveCompanyId(companySelect?.value || '');

        setTimeout(() => {
            closeModal();
        }, 0);
    });

    return backdrop;
}

export function openReferenceModal({ learnerId, learnerName, lang = 'ru' }) {
    if (!stylesInjected) {
        addStyle(buildStyles());
        stylesInjected = true;
    }

    if (!debugRegistered) {
        registerDebugState('referenceModal', () => ({ ...lastState }));
        debugRegistered = true;
    }

    const backdrop = ensureModalElements();
    const form = backdrop.querySelector('#hero-ref-form');
    const allLink = backdrop.querySelector('.hero-ref-all-link');
    const csrfInput = backdrop.querySelector('#hero-ref-csrf');
    const learnerIdInput = backdrop.querySelector('#hero-ref-learner-id');
    const studentNameEl = backdrop.querySelector('#hero-ref-student-name');
    const studentIdBadge = backdrop.querySelector('#hero-ref-student-id-badge');
    const companySelect = backdrop.querySelector('#hero-ref-company');
    const templateSelect = backdrop.querySelector('#hero-ref-template');
    const templateError = backdrop.querySelector('#hero-ref-template-error');
    const loadingEl = backdrop.querySelector('#hero-ref-loading');
    const errorBox = backdrop.querySelector('#hero-ref-error-box');
    const errorText = backdrop.querySelector('#hero-ref-error-text');
    const retryBtn = backdrop.querySelector('#hero-ref-retry');
    const fieldsEl = backdrop.querySelector('#hero-ref-fields');
    const submitBtn = backdrop.querySelector('#hero-ref-submit');

    const safeLang = (lang || 'ru').toLowerCase();
    if (allLink) allLink.href = `/${safeLang}/reference/index`;
    if (learnerIdInput) learnerIdInput.value = String(learnerId || '');
    if (studentNameEl) studentNameEl.textContent = learnerName || `Студент #${learnerId}`;
    if (studentIdBadge) studentIdBadge.textContent = learnerId ? `ID: ${learnerId}` : '';

    templateSelect?.classList.remove('is-invalid');
    templateError?.classList.remove('is-visible');

    lastState.open = true;
    lastState.learnerId = String(learnerId || '');
    backdrop.classList.add('is-open');

    const loadOptions = () => {
        lastState.loading = true;
        if (loadingEl) loadingEl.style.display = 'block';
        if (errorBox) errorBox.style.display = 'none';
        if (fieldsEl) fieldsEl.style.display = 'none';
        if (submitBtn) submitBtn.disabled = true;

        fetchReferenceOptions(safeLang)
            .then((data) => {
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
                let defaultCompany = '';
                if (data.companies.length === 1) {
                    defaultCompany = data.companies[0].value;
                } else if (savedCompany && data.companies.some((c) => c.value === savedCompany)) {
                    defaultCompany = savedCompany;
                } else if (data.companies.length > 0) {
                    defaultCompany = data.companies[0].value;
                }

                populateSelect(companySelect, 'Выберите организацию ...', data.companies, defaultCompany);
                // Шаблон документа всегда сбрасываем в пустое значение при каждом открытии
                populateSelect(templateSelect, 'Выберите шаблон ...', data.templates, '');

                if (loadingEl) loadingEl.style.display = 'none';
                if (fieldsEl) fieldsEl.style.display = 'block';
                if (submitBtn) submitBtn.disabled = false;

                requestAnimationFrame(() => {
                    templateSelect?.focus();
                });
            })
            .catch((err) => {
                lastState.loading = false;
                if (loadingEl) loadingEl.style.display = 'none';
                if (errorBox) errorBox.style.display = 'block';
                if (errorText) {
                    errorText.textContent = `Не удалось загрузить форму справок (${err?.message || 'ошибка сети'}).`;
                }
            });
    };

    if (retryBtn) {
        retryBtn.onclick = () => {
            optionsCache.delete(safeLang);
            loadOptions();
        };
    }

    loadOptions();
}
