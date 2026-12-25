import { initDiplomPrint } from './features/diplom-print.js';
import { initFastRatings } from './features/fast-ratings.js';
import { initGradebookCompact } from './features/gradebook.js';
import { initNavigation } from './features/navigation.js';
import { initSyncDataWatcher } from './features/sync-watcher.js';
import { initTranscriptButtons } from './features/transcript.js';
import { initDebugBridge } from './utils/debug.js';

const activeFeatures = [];

if (initDiplomPrint()) {
    activeFeatures.push('diplom-print');
}

const path = window.location.pathname;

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

if (initGradebookCompact(path)) {
    activeFeatures.push('gradebook');
}

initDebugBridge(__SCRIPT_VERSION__, activeFeatures);
