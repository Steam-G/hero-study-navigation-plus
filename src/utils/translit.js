export function transliterateToLatin(text) {
    const map = {
        'а': 'a',  'ә': 'a',  'б': 'b',  'в': 'v',  'г': 'g',  'ғ': 'g',
        'д': 'd',  'е': 'e',  'ё': 'yo', 'ж': 'zh', 'з': 'z',  'и': 'i',
        'й': 'y',  'к': 'k',  'қ': 'k',  'л': 'l',  'м': 'm',  'н': 'n',
        'ң': 'n',  'о': 'o',  'ө': 'o',  'п': 'p',  'р': 'r',  'с': 's',
        'т': 't',  'у': 'u',  'ұ': 'u',  'ү': 'u',  'ф': 'f',  'х': 'kh',
        'һ': 'h',  'ц': 'ts', 'ч': 'ch', 'ш': 'sh', 'щ': 'shch',
        'ъ': '',   'ы': 'y',  'і': 'i',  'ь': '',   'э': 'e',  'ю': 'yu',
        'я': 'ya'
    };

    let result = '';
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const lower = char.toLowerCase();

        if (!(lower in map)) {
            result += char;
            continue;
        }

        const mapped = map[lower];
        const isUpper = char !== lower;

        if (!isUpper || !mapped) {
            result += mapped;
        } else {
            const nextChar = text[i + 1] || '';
            const isNextUpper = nextChar !== nextChar.toLowerCase() && nextChar === nextChar.toUpperCase();
            result += isNextUpper
                ? mapped.toUpperCase()
                : mapped.charAt(0).toUpperCase() + mapped.slice(1);
        }
    }
    return result;
}

export function attachTranslitButton({ btnId, targetInput, sourceInputs, emptyAlertText }) {
    if (!targetInput || document.getElementById(btnId)) return;

    const btn = document.createElement('button');
    btn.id = btnId;
    btn.textContent = 'На латиницу';
    btn.type = 'button';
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

    btn.addEventListener('click', function (e) {
        e.preventDefault();

        let sourceValue = '';
        for (const input of sourceInputs) {
            if (input && input.value.trim() !== '') {
                sourceValue = input.value.trim();
                break;
            }
        }

        if (sourceValue !== '') {
            targetInput.value = transliterateToLatin(sourceValue);
            targetInput.dispatchEvent(new Event('input', { bubbles: true }));
            targetInput.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
            alert(emptyAlertText);
        }
    });
}
