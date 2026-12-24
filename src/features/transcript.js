// --- БЛОК 3: Бронебойный поиск и внедрение кнопок в Транскрипт ---
export function initTranscriptButtons(path) {
    if (!path.includes('/ru/transcript/')) return false;

    const semesterMap = {
        "Весенний 2021": 98, "Осенний 2021": 99, "Осенний 2022": 101,
        "Весенний 2023": 102, "Осенний 2023": 103, "Осенний 2024": 105,
        "Весенний 2025": 106, "Осенний 2025": 107, "Летний 2022": 109,
        "Весенний 2026": 112, "Осенний 2026": 113, "Весенний 2027": 114,
        "Летний 2023": 115, "Осенний 2027": 116, "Весенний 2028": 117,
        "Летний 2024": 118, "Осенний 2028": 119, "Весенний 2029": 120,
        "Летний 2025": 123, "Осенний 2029": 125
    };

    function injectTranscriptButtons() {
        // Сканируем все таблицы на странице
        const tables = document.querySelectorAll('table');

        tables.forEach(table => {
            // Динамически ищем, в каких колонках лежат нужные нам данные
            const headers = Array.from(table.querySelectorAll('thead th, thead td'));
            const idIndex = headers.findIndex(h => h.textContent.toUpperCase().includes('ID ДИСЦИПЛИНЫ'));
            const semIndex = headers.findIndex(h => h.textContent.toUpperCase().includes('СЕМЕСТР'));

            // Если это таблица без таких колонок — игнорируем ее
            if (idIndex === -1 || semIndex === -1) return;

            const rows = table.querySelectorAll('tbody tr');

            rows.forEach(row => {
                const cells = row.querySelectorAll('td');
                // Проверяем, что в строке хватает ячеек для наших индексов
                if (cells.length > Math.max(idIndex, semIndex)) {
                    const idCell = cells[idIndex];
                    const semCell = cells[semIndex];

                    // Если кнопка еще не добавлена
                    if (idCell && semCell && !idCell.querySelector('.hero-transcript-fast-btn')) {
                        // Очищаем ID от всего, кроме цифр (чтобы скрипт не падал из-за невидимых символов)
                        const subjectId = idCell.textContent.replace(/\D/g, '');

                        // Нормализуем пробелы в названии семестра (двойные пробелы -> одинарные)
                        const semesterName = semCell.textContent.replace(/\s+/g, ' ').trim();

                        // Если у нас получилось найти и цифры, и семестр в словаре
                        if (subjectId && semesterMap[semesterName]) {
                            const semesterId = semesterMap[semesterName];
                            // Генерируем ссылку от корня сайта
                            const link = `/ru/load/draw-learner-all?semester_id=${semesterId}&subject_id=${subjectId}&page=1&per-page=10`;

                            const btn = document.createElement('a');
                            btn.href = link;
                            btn.target = '_blank';
                            btn.innerHTML = '📝';
                            btn.className = 'hero-transcript-fast-btn';
                            btn.title = 'Перейти к массовой регистрации';
                            btn.style.cssText = `
                                margin-left: 8px;
                                text-decoration: none;
                                font-size: 16px;
                                cursor: pointer;
                                transition: transform 0.2s ease;
                                display: inline-block;
                                vertical-align: middle;
                            `;
                            btn.onmouseenter = () => btn.style.transform = 'scale(1.2)';
                            btn.onmouseleave = () => btn.style.transform = 'scale(1)';

                            // Чтобы иконка не "спрыгивала" на новую строку при узких колонках
                            idCell.style.whiteSpace = 'nowrap';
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
