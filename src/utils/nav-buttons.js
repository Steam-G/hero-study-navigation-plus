export const BUTTON_STYLE = `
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

export const TOOLTIP_STYLE = `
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

export function createButtons(studentId, containerElement, buttons) {
    if (!containerElement || !containerElement.parentNode) return;
    if (containerElement.parentElement && containerElement.parentElement.classList.contains('hero-nav-header-wrap')) {
        return;
    }

    const wrapper = document.createElement('div');
    wrapper.className = 'hero-nav-header-wrap';
    wrapper.style.display = 'inline-flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.gap = '8px';

    containerElement.parentNode.insertBefore(wrapper, containerElement);
    wrapper.appendChild(containerElement);

    buttons.forEach(({ label, url, icon, onClick }) => {
        const button = document.createElement('a');
        button.href = url ? url(studentId) : '#';
        button.className = 'hero-nav-btn';
        button.innerText = icon;
        button.style.cssText = BUTTON_STYLE;

        if (typeof onClick === 'function') {
            button.addEventListener('click', (event) => {
                onClick(event, studentId);
            });
        }

        const tooltip = document.createElement('span');
        tooltip.className = 'hero-nav-tooltip';
        tooltip.textContent = label;
        tooltip.style.cssText = TOOLTIP_STYLE;
        button.appendChild(tooltip);

        button.onmouseenter = () => {
            button.style.transform = 'scale(1.15)';
            tooltip.style.opacity = '1';
        };
        button.onmouseleave = () => {
            button.style.transform = 'scale(1)';
            tooltip.style.opacity = '0';
        };

        wrapper.appendChild(button);
    });
}
