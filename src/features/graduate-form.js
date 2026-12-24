import { findInputByLabel, waitForElement } from '../utils/dom.js';
import { attachTranslitButton } from '../utils/translit.js';

export function initGraduateUpdateForm() {
    waitForElement('#email', (emailInput) => {
        const form = emailInput.closest('form') || document;

        const lastNameEnInput = document.getElementById('sur_name_en') || findInputByLabel(form, 'Фамилия En');
        const firstNameEnInput = findInputByLabel(form, 'Имя En') || form.querySelector('#name_en, #first_name_en');

        const lastNameInput = findInputByLabel(form, 'Фамилия') || form.querySelector('#sur_name, #surname, #last_name');
        const lastNameDocInput = findInputByLabel(form, 'Фамилия (удостоверение)');

        const firstNameInput = findInputByLabel(form, 'Имя') || form.querySelector('#first_name, #name');
        const firstNameDocInput = findInputByLabel(form, 'Имя (удостоверение)');

        // Кнопка транслитерации для "Имя En"
        attachTranslitButton({
            btnId: 'translit-first-name-btn',
            targetInput: firstNameEnInput,
            sourceInputs: [firstNameInput, firstNameDocInput],
            emptyAlertText: 'Заполните поле "Имя" перед транслитерацией.'
        });

        // Кнопка транслитерации для "Фамилия En"
        attachTranslitButton({
            btnId: 'translit-last-name-btn',
            targetInput: lastNameEnInput,
            sourceInputs: [lastNameInput, lastNameDocInput],
            emptyAlertText: 'Заполните поле "Фамилия" перед транслитерацией.'
        });

        // Кнопка "Сгенерировать Email"
        if (lastNameEnInput && emailInput && !document.getElementById('generate-email-btn')) {
            const btn = document.createElement('button');
            btn.id = 'generate-email-btn';
            btn.textContent = 'Сгенерировать Email';
            btn.type = 'button';
            btn.style.cssText = 'margin-left: 10px; padding: 6px 12px; cursor: pointer; background-color: #0056b3; color: white; border: none; border-radius: 4px; font-size: 12px; vertical-align: middle;';

            emailInput.parentNode.insertBefore(btn, emailInput.nextSibling);

            btn.addEventListener('click', function (e) {
                e.preventDefault();
                const lastName = lastNameEnInput.value.trim();
                if (lastName !== '') {
                    emailInput.value = lastName + '@k.kz';
                    emailInput.dispatchEvent(new Event('input', { bubbles: true }));
                    emailInput.dispatchEvent(new Event('change', { bubbles: true }));
                } else {
                    alert('Заполните поле "Фамилия En" перед генерацией email.');
                }
            });
        }
    });
}
