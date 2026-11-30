/*******************************************************************************
    External Android download manager settings bridge.
******************************************************************************/

/* global chrome */

import µb from './background.js';

(() => {
    if (
        typeof chrome !== 'object' ||
        chrome.runtime?.onMessage === undefined
    ) {
        return;
    }

    const packages = {
        adm: 'com.dv.adm',
        'adm-pro': 'com.dv.adm.pay',
        '1dm': 'idm.internet.download.manager',
        '1dm-plus': 'idm.internet.download.manager.plus',
    };

    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        if (message?.what !== 'externalDownloadManagerSettings') {
            return;
        }

        const settings = µb.userSettings;
        const app = settings.externalDownloadManagerApp;

        sendResponse({
            enabled: settings.externalDownloadManagerEnabled === true,
            packageName: packages[app] || null,
        });
    });
})();
