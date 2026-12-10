const { describe, it } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const T = require('../code/public/assets/js/transformations.js');

const PUBLIC_DIR = path.join(__dirname, '..', 'code', 'public');
const ASSET_STAMP = /\/assets\/(?:js\/(?:transformations|app|ads)\.js|css\/styles\.css)\?v=(\d{8})/g;
const EXAMPLE_ROW = /<td class="example-in">([^<]*)<\/td><td class="example-out">([^<]*)<\/td>/g;
const MIN_EXAMPLES = 4;

function readPage(sitePath) {
    return fs.readFileSync(path.join(PUBLIC_DIR, sitePath, 'index.html'), 'utf8');
}

function decodeEntities(text) {
    return text.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
}

const keys = Object.keys(T.transformations);

describe('transformation page content', () => {
    keys.forEach((key) => {
        const transformation = T.transformations[key];
        const html = readPage(T.getTransformationPath(key));

        it(key + ': every written example matches the real transformation', () => {
            const rows = Array.from(html.matchAll(EXAMPLE_ROW));
            assert.ok(rows.length >= MIN_EXAMPLES, 'expected at least ' + MIN_EXAMPLES + ' examples, found ' + rows.length);
            rows.forEach((row) => {
                const input = decodeEntities(row[1]);
                assert.strictEqual(decodeEntities(row[2]), transformation.fn(input), 'example for "' + input + '"');
            });
        });

        it(key + ': links to every other transformation, About and Privacy', () => {
            keys.filter((other) => other !== key).forEach((other) => {
                assert.ok(html.includes('<a href="' + T.getTransformationPath(other) + '">'), 'missing link to ' + other);
            });
            assert.ok(html.includes('<a href="/about/">'), 'missing About link');
            assert.ok(html.includes('<a href="/privacy/">'), 'missing Privacy link');
        });
    });
});

describe('asset version stamps', () => {
    it('should be the same on every page', () => {
        const sitePaths = keys.map((key) => T.getTransformationPath(key)).concat(['/about/', '/privacy/']);
        const stamps = new Set();
        sitePaths.forEach((sitePath) => {
            const found = Array.from(readPage(sitePath).matchAll(ASSET_STAMP));
            assert.ok(found.length > 0, sitePath + ' loads no stamped asset');
            found.forEach((match) => stamps.add(match[1]));
        });
        assert.strictEqual(stamps.size, 1, 'stamps differ: ' + Array.from(stamps).join(', '));
    });
});

describe('privacy page', () => {
    const html = readPage('/privacy/');

    it('should carry the advertising disclosures and opt-out links', () => {
        assert.ok(html.includes('use cookies to serve ads'));
        assert.ok(html.includes('https://www.google.com/settings/ads'));
        assert.ok(html.includes('aboutads.info'));
    });
});

describe('Google Analytics tag', () => {
    const MEASUREMENT_ID = 'G-7PKWNDQ1FP';
    const sitePaths = ['/'].concat(keys.map((key) => T.getTransformationPath(key)), ['/about/', '/privacy/']);

    Array.from(new Set(sitePaths)).forEach((sitePath) => {
        it(sitePath + ' loads the tag first in <head> and configures it', () => {
            const html = readPage(sitePath);
            const head = html.slice(html.indexOf('<head>'), html.indexOf('</head>'));
            assert.ok(head.includes('https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID), 'missing gtag.js');
            assert.ok(head.includes("gtag('config', '" + MEASUREMENT_ID + "', { page_location: location.origin + location.pathname });"), 'missing config call without the query string');
            assert.ok(head.indexOf('googletagmanager') < head.indexOf('<meta'), 'tag must come right after <head>');
        });
    });

    it('/oodle/ redirect page does not count a page view', () => {
        assert.ok(!readPage('/oodle/').includes('googletagmanager'));
    });

    it('privacy page discloses Google Analytics', () => {
        const html = readPage('/privacy/');
        assert.ok(html.includes('Google Analytics'));
        assert.ok(html.includes('https://tools.google.com/dlpage/gaoptout'));
    });
});
