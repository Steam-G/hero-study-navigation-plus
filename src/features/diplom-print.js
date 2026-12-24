import { addStyle } from '../utils/gm.js';

export function initDiplomPrint() {
    if (!window.location.href.includes('/ru/diplom/print')) return false;

    addStyle('.diplom-macros-free-text { white-space: normal !important; }');
    return true;
}
