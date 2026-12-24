export function addStyle(css) {
    if (typeof GM_addStyle === 'function') {
        GM_addStyle(css);
        return;
    }

    const style = document.createElement('style');
    style.textContent = css;
    (document.head || document.documentElement).appendChild(style);
}

export function notify(options) {
    if (typeof GM_notification !== 'function') return;

    try {
        GM_notification(options);
    } catch (_) {
        // Игнорируем, если системные уведомления запрещены в браузере
    }
}
