const stateGetters = new Map();
let listenerAttached = false;

export function registerDebugState(key, getter) {
    stateGetters.set(key, getter);
}

export function initDebugBridge(version, activeFeatures) {
    const root = document.documentElement;
    if (!root) return;

    root.dataset.heroNavVersion = version;
    root.dataset.heroNavFeatures = activeFeatures.join(',');

    if (listenerAttached) return;
    listenerAttached = true;

    document.addEventListener('hero-study:inspect', () => {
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
        console.info('[Hero.Study навигация+]', snapshot);
    });
}
