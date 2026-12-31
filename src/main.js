import { initDarkMode } from './features/dark-mode.js';
import { initDiplomPrint } from './features/diplom-print.js';
import { initFastRatings } from './features/fast-ratings.js';
import { initGradebookCompact } from './features/gradebook.js';
import { initIupCompact } from './features/iup-view.js';
import { initNavigation } from './features/navigation.js';
import { initSyncDataCompact } from './features/sync-view.js';
import { initSyncDataWatcher } from './features/sync-watcher.js';
import { initTranscriptCompact } from './features/transcript-view.js';
import { initTranscriptButtons } from './features/transcript.js';
import { initDebugBridge } from './utils/debug.js';

function onDomReady(fn) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fn, { once: true });
        return;
    }
    fn();
}

const activeFeatures = [];
const path = window.location.pathname;

if (initDarkMode(path)) {
    activeFeatures.push('dark-mode');
}

onDomReady(() => {
    if (initDiplomPrint()) {
        activeFeatures.push('diplom-print');
    }

    activeFeatures.push(...initNavigation(path));

    if (initFastRatings(path)) {
        activeFeatures.push('fast-ratings');
    }

    if (initTranscriptButtons(path)) {
        activeFeatures.push('transcript');
    }

    if (initSyncDataWatcher(path)) {
        activeFeatures.push('sync-watcher');
    }

    if (initSyncDataCompact(path)) {
        activeFeatures.push('sync-view');
    }

    if (initGradebookCompact(path)) {
        activeFeatures.push('gradebook');
    }

    if (initIupCompact(path)) {
        activeFeatures.push('iup-view');
    }

    if (initTranscriptCompact(path)) {
        activeFeatures.push('transcript-view');
    }

    initDebugBridge(__SCRIPT_VERSION__, activeFeatures);
});
