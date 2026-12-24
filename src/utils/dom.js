export function waitForElement(selector, callback) {
    const existing = document.querySelector(selector);
    if (existing) {
        callback(existing);
        return;
    }

    const targetNode = document.body || document.documentElement;
    const observerOptions = { childList: true, subtree: true };

    const observer = new MutationObserver(() => {
        const el = document.querySelector(selector);
        if (el) {
            observer.disconnect();
            callback(el);
        }
    });

    observer.observe(targetNode, observerOptions);
}

export function findInputByLabel(root, labelText) {
    const target = labelText.trim().toLowerCase();
    const labels = Array.from(root.querySelectorAll('label'));

    const label = labels.find(lbl => {
        const cleanText = lbl.textContent.replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
        return cleanText === target;
    });

    if (!label) return null;

    if (label.htmlFor) {
        const byFor = document.getElementById(label.htmlFor);
        if (byFor) return byFor;
    }

    const container = label.closest('.form-group, [class*="col-"]') || label.parentElement;
    return container ? container.querySelector('input, textarea') : null;
}
