/*******************************************************************************
    Experimental external Android download manager integration.
******************************************************************************/

/* global chrome */

import µb from './background.js';

(() => {
    if (
        typeof chrome !== 'object' ||
        chrome.downloads?.onCreated === undefined ||
        chrome.tabs?.create === undefined
    ) {
        return;
    }

    const packages = {
        adm: 'com.dv.adm',
        'adm-pro': 'com.dv.adm.pay',
        '1dm': 'idm.internet.download.manager',
        '1dm-plus': 'idm.internet.download.manager.plus',
    };

    const launched = new Set();

    const onDownloadCreated = async item => {
        const settings = µb.userSettings;

        if (settings.externalDownloadManagerEnabled !== true) {
            return;
        }

        if (launched.has(item.id)) { return; }

        const rawURL = item.finalUrl || item.url || '';
        let url;

        try {
            url = new URL(rawURL);
        } catch {
            return;
        }

        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            return;
        }

        if (item.state && item.state !== 'in_progress') {
            return;
        }

        const packageName = packages[settings.externalDownloadManagerApp];
        if (packageName === undefined) { return; }

        // Do not redirect browser-internal or extension downloads.
        if (
            item.mime === 'application/x-chrome-extension' ||
            url.hostname === 'localhost' ||
            url.hostname === '127.0.0.1'
        ) {
            return;
        }

        const intentURL =
            'intent://' +
            url.host +
            url.pathname +
            url.search +
            '#Intent;scheme=' +
            url.protocol.slice(0, -1) +
            ';package=' +
            packageName +
            ';end';

        launched.add(item.id);

        try {
            await chrome.tabs.create({
                url: intentURL,
                active: true,
            });

            console.info(
                '[uBO External Download Manager] Intent launched:',
                packageName
            );
        } catch (error) {
            launched.delete(item.id);
            console.error(
                '[uBO External Download Manager] Intent launch failed:',
                error
            );
        }
    };

    chrome.downloads.onCreated.addListener(onDownloadCreated);
})();
