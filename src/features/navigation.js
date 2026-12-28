import { waitForElement } from '../utils/dom.js';
import { createButtons } from '../utils/nav-buttons.js';
import { initGraduateUpdateForm } from './graduate-form.js';
import { openReferenceModal } from './reference-modal.js';

// --- БЛОК 1: Кнопки навигации ---
export function initNavigation(path) {
    if (path.includes('/ru/learner/view')) {
        waitForElement('h1', (headerElement) => {
            const studentId = new URLSearchParams(window.location.search).get('id');
            if (!studentId || isNaN(studentId)) return;

            createButtons(studentId, headerElement, [
                { label: 'Транскрипт', url: id => `/ru/transcript/${id}`, icon: '📄' },
                { label: 'Диплом', url: id => `/ru/diplom/view?id=${id}`, icon: '🎓' }
            ]);
        });
        return ['navigation:learner-view'];
    }

    if (path.includes('/ru/learner/')) {
        waitForElement('h1.ellipse-text.line-2', (studentNameElement) => {
            const studentId = window.location.pathname.split('/').pop();
            if (!studentId || isNaN(studentId)) return;

            createButtons(studentId, studentNameElement, [
                { label: 'Транскрипт', url: id => `/ru/transcript/${id}`, icon: '📄' },
                { label: 'Диплом', url: id => `/ru/diplom/view?id=${id}`, icon: '🎓' },
                { label: 'Расписание', url: id => `/ru/schedule-learner/view/?id=${id}`, icon: '🗓️' },
                { label: 'Успеваемость', url: id => `/ru/report/learner-report?year_id=12&semester_id=112&qualification_id=4&learner_id=${id}`, icon: '💼' }
            ]);
        });
        return ['navigation:learner'];
    }

    if (path.includes('/ru/diplom/view')) {
        waitForElement('h1', (headerElement) => {
            const studentId = new URLSearchParams(window.location.search).get('id');
            if (!studentId || isNaN(studentId)) return;
            createButtons(studentId, headerElement, [{ label: 'Профиль студента', url: id => `/ru/learner/${id}`, icon: '👤' }]);
        });
        return ['navigation:diplom-view'];
    }

    if (path.includes('/ru/diplom/')) {
        waitForElement('h1', (headerElement) => {
            const studentId = window.location.pathname.split('/').pop();
            if (!studentId || isNaN(studentId)) return;
            createButtons(studentId, headerElement, [{ label: 'Профиль студента', url: id => `/ru/learner/${id}`, icon: '👤' }]);
        });
        return ['navigation:diplom'];
    }

    if (path.includes('/ru/graduate/')) {
        const matched = ['navigation:graduate'];

        waitForElement('h1.ellipse-text.line-2', (studentNameElement) => {
            const studentId = window.location.pathname.split('/').pop();
            if (!studentId || isNaN(studentId)) return;

            createButtons(studentId, studentNameElement, [
                { label: 'Транскрипт', url: id => `/ru/transcript/${id}`, icon: '📄' },
                { label: 'Диплом', url: id => `/ru/diplom/view?id=${id}`, icon: '🎓' }
            ]);
        });

        if (path.includes('/ru/graduate/update')) {
            initGraduateUpdateForm();
            matched.push('graduate-update-form');
        }

        return matched;
    }

    if (path.includes('/ru/sync-data/view')) {
        waitForElement('h1', (headerElement) => {
            const id = new URLSearchParams(window.location.search).get('id');
            if (!id || isNaN(id)) return;

            createButtons(id, headerElement, [
                { label: 'Синхронизировать', url: () => `/ru/sync-data/create${window.location.search}`, icon: '🔄' },
                { label: 'ИУПы активные', url: (currentId) => `/ru/individual-education-plan/index?learner_id=${currentId}`, icon: '📋' },
                { label: 'ИУПы архивные', url: (currentId) => `/ru/individual-education-plan/archive?learner_id=${currentId}`, icon: '🗄' }
            ]);
        });
        return ['navigation:sync-data-view'];
    }

    if (/\/individual-education-plan\/(?:view(?:-[a-z-]+)?|\d+)(?:\/|$)/i.test(path)) {
        waitForElement('.individual-education-plan-view .content-page-navigations h1', (headerElement) => {
            const learnerLink = document.querySelector('.individual-education-plan-view table.detail-view a[href*="/learner/"]');
            const href = learnerLink?.getAttribute('href') || '';
            const match = href.match(/\/learner\/(?:view\?id=)?(\d+)/);
            const learnerId = match ? match[1] : null;
            if (!learnerId) return;

            const langMatch = path.match(/^\/(ru|kk|en)(?:\/|$)/i);
            const lang = langMatch ? langMatch[1].toLowerCase() : 'ru';

            createButtons(learnerId, headerElement, [
                { label: 'Транскрипт', url: id => `/${lang}/transcript/${id}`, icon: '📄' }
            ]);
        });
        return ['navigation:iup-view'];
    }

    if (/^\/(ru|kk|en)\/transcript\/(?:view|\d+)(?:\/|$)/i.test(path)) {
        waitForElement('.page-content--wrapper .transcript-view h1', (headerElement) => {
            const pathMatch = path.match(/^\/(ru|kk|en)\/transcript\/(\d+)(?:\/|$)/i);
            const langMatch = path.match(/^\/(ru|kk|en)(?:\/|$)/i);
            const lang = langMatch ? langMatch[1].toLowerCase() : 'ru';

            let studentId = pathMatch ? pathMatch[2] : new URLSearchParams(window.location.search).get('id');
            if (!studentId || isNaN(studentId)) {
                const learnerLink = document.querySelector('.transcript-view table.detail-view a[href*="/learner/"]');
                const m = (learnerLink?.getAttribute('href') || '').match(/\/learner\/(?:view\?id=)?(\d+)/);
                studentId = m ? m[1] : null;
            }
            if (!studentId) return;

            const learnerName = (headerElement.textContent || '').replace(/\s+/g, ' ').trim();

            createButtons(studentId, headerElement, [
                { label: 'ИУПы активные', url: id => `/${lang}/individual-education-plan/index?learner_id=${id}`, icon: '📋' },
                { label: 'Диплом', url: id => `/${lang}/diplom/view?id=${id}`, icon: '🎓' },
                {
                    label: 'Справки',
                    url: () => `/${lang}/reference/index`,
                    icon: '📑',
                    onClick: (event, id) => {
                        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) {
                            return;
                        }
                        event.preventDefault();
                        openReferenceModal({ learnerId: id, learnerName, lang });
                    }
                }
            ]);
        });
        return ['navigation:transcript-view'];
    }

    return [];
}
