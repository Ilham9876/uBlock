/*******************************************************************************
    External Android download manager click handler.
******************************************************************************/

/* global chrome */

(() => {
    if (
        typeof chrome !== 'object' ||
        chrome.runtime?.sendMessage === undefined
    ) {
        return;
    }

    let config = null;

    // Ambil konfigurasi lebih awal, sebelum pengguna mengeklik tautan.
    try {
        chrome.runtime.sendMessage(
            { what: 'externalDownloadManagerSettings' },
            response => {
                if (chrome.runtime.lastError) {
                    config = null;
                    return;
                }
                config = response || null;
            }
        );
    } catch {
        config = null;
    }

    const downloadableExtensions =
        /\.(?:7z|apk|bin|bz2|cab|csv|deb|dmg|docx?|exe|gif|gz|iso|jar|jpeg?|m4a|mkv|mp3|mp4|msi|pdf|png|pptx?|rar|tar|torrent|txt|wav|webm|xlsx?|zip)(?:$|[?#])/i;

    const packageNamePattern = /^[a-zA-Z0-9_.]+$/;

    const onClick = event => {
        if (event.isTrusted !== true || event.defaultPrevented) {
            return;
        }

        if (event.button !== 0 || event.ctrlKey || event.metaKey ||
            event.shiftKey || event.altKey) {
            return;
        }

        if (
            config?.enabled !== true ||
            !packageNamePattern.test(config.packageName || '')
        ) {
            return;
        }

        const target = event.target;
        if (!(target instanceof Element)) {
            return;
        }

        const anchor = target.closest('a[href]');
        if (!(anchor instanceof HTMLAnchorElement)) {
            return;
        }

        if (
            anchor.hasAttribute('target') &&
            anchor.target !== '' &&
            anchor.target !== '_self'
        ) {
            return;
        }

        if (anchor.hasAttribute('data-no-external-download')) {
            return;
        }

        const rawURL = anchor.href;
        let url;

        try {
            url = new URL(rawURL);
        } catch {
            return;
        }

        if (url.protocol !== 'http:' && url.protocol !== 'https:') {
            return;
        }

        if (
            url.hostname === 'localhost' ||
            url.hostname === '127.0.0.1'
        ) {
            return;
        }

        // Hanya tautan yang jelas merupakan unduhan.
        const isDownload =
            anchor.hasAttribute('download') ||
            downloadableExtensions.test(url.pathname + url.search);

        if (!isDownload) {
            return;
        }

        const fallbackURL = encodeURIComponent(url.href);
        const intentURL =
            'intent://' +
            url.host +
            url.pathname +
            url.search +
            '#Intent;scheme=' +
            url.protocol.slice(0, -1) +
            ';package=' +
            config.packageName +
            ';S.browser_fallback_url=' +
            fallbackURL +
            ';end';

        // Pertahankan aktivasi klik pengguna.
        event.preventDefault();
        event.stopImmediatePropagation();

        try {
            window.location.href = intentURL;
        } catch (error) {
            console.error(
                '[uBO External Download Manager] Intent navigation failed:',
                error
            );

            // Jangan membuang URL asli jika navigasi Intent gagal.
            window.location.href = url.href;
        }
    };

    document.addEventListener('click', onClick, true);
})();
