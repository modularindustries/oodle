/**
 * Bottom ad bar (Google AdSense).
 *
 * AD_CONFIG.client alone loads the AdSense script, which is how Google
 * verifies the site. The ad bar itself needs AD_CONFIG.slot as well; until
 * then production shows no bar, and a local server shows a dashed
 * placeholder so the layout can be checked.
 */

(function(root) {
    'use strict';

    var AD_CONFIG = Object.freeze({
        client: 'ca-pub-5495164949971813', // AdSense publisher id
        slot: '9838481396' // Ad unit "oodle bottom bar"
    });

    var WIDE_BREAKPOINT = 768; // keep in step with styles.css
    var WIDE_SIZE = Object.freeze({ width: 728, height: 90 });
    var NARROW_SIZE = Object.freeze({ width: 320, height: 50 });
    var LOADER_URL = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=';

    function hasValidClient(config) {
        return Boolean(config) && /^ca-pub-\d{16}$/.test(config.client);
    }

    function isValidAdConfig(config) {
        return hasValidClient(config) && /^\d+$/.test(config.slot);
    }

    function pickAdSize(viewportWidth) {
        return viewportWidth >= WIDE_BREAKPOINT ? WIDE_SIZE : NARROW_SIZE;
    }

    function isLocalHost(hostname) {
        return hostname === 'localhost' || hostname === '127.0.0.1';
    }

    function createBar(document) {
        var bar = document.createElement('aside');
        bar.id = 'ad-bar';
        bar.setAttribute('aria-label', 'Advertisement');
        return bar;
    }

    function createPlaceholder(document, size) {
        var placeholder = document.createElement('div');
        placeholder.className = 'ad-placeholder';
        placeholder.style.width = size.width + 'px';
        placeholder.style.height = size.height + 'px';
        placeholder.textContent = 'Ad space ' + size.width + ' x ' + size.height;
        return placeholder;
    }

    function createAdUnit(document, config, size, testMode) {
        var unit = document.createElement('ins');
        unit.className = 'adsbygoogle';
        unit.style.display = 'inline-block';
        unit.style.width = size.width + 'px';
        unit.style.height = size.height + 'px';
        unit.setAttribute('data-ad-client', config.client);
        unit.setAttribute('data-ad-slot', config.slot);
        if (testMode) {
            unit.setAttribute('data-adtest', 'on');
        }
        return unit;
    }

    /**
     * AdSense marks the unit with data-ad-status once it has answered.
     * When no ad came back, give the reserved space back to the page.
     */
    function collapseWhenUnfilled(window, unit) {
        if (typeof window.MutationObserver !== 'function') {
            return;
        }
        var observer = new window.MutationObserver(function() {
            var status = unit.getAttribute('data-ad-status');
            if (status === 'unfilled') {
                window.document.body.classList.remove('has-ad-bar');
            }
            if (status) {
                observer.disconnect();
            }
        });
        observer.observe(unit, { attributes: true, attributeFilter: ['data-ad-status'] });
    }

    function loadAdScript(document, client) {
        var script = document.createElement('script');
        script.async = true;
        script.src = LOADER_URL + encodeURIComponent(client);
        script.crossOrigin = 'anonymous';
        script.onerror = function() {
            // Blocked or offline: give the space back to the page.
            if (document.body) {
                document.body.classList.remove('has-ad-bar');
            }
            console.warn('Ad script could not be loaded; ad bar hidden.');
        };
        document.head.appendChild(script);
    }

    function initAds(window) {
        var document = window.document;
        var local = isLocalHost(window.location.hostname);
        var enabled = isValidAdConfig(AD_CONFIG);

        // The script goes on the live site as soon as the publisher id is
        // known, so Google can verify ownership before an ad unit exists.
        if (hasValidClient(AD_CONFIG) && !local) {
            loadAdScript(document, AD_CONFIG.client);
        }

        if (!enabled && !local) {
            return;
        }

        var size = pickAdSize(window.innerWidth);
        var bar = createBar(document);

        if (enabled) {
            var unit = createAdUnit(document, AD_CONFIG, size, local);
            collapseWhenUnfilled(window, unit);
            bar.appendChild(unit);
        } else {
            bar.appendChild(createPlaceholder(document, size));
        }

        document.body.appendChild(bar);
        document.body.classList.add('has-ad-bar');

        if (enabled) {
            if (local) {
                loadAdScript(document, AD_CONFIG.client);
            }
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        }
    }

    var publicAPI = {
        hasValidClient: hasValidClient,
        isValidAdConfig: isValidAdConfig,
        pickAdSize: pickAdSize,
        isLocalHost: isLocalHost
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = publicAPI;
    }

    if (typeof window !== 'undefined') {
        window.WhimsicalAds = publicAPI;
        if (window.document.readyState === 'loading') {
            window.document.addEventListener('DOMContentLoaded', function() {
                initAds(window);
            });
        } else {
            initAds(window);
        }
    }

})(typeof window !== 'undefined' ? window : this);
