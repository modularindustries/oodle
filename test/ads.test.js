const { describe, it } = require('node:test');
const assert = require('node:assert');
const Ads = require('../code/public/assets/js/ads.js');

describe('isValidAdConfig', () => {
    it('should accept a publisher id and numeric slot', () => {
        assert.strictEqual(Ads.isValidAdConfig({ client: 'ca-pub-1234567890123456', slot: '1234567890' }), true);
    });

    it('should reject empty placeholders', () => {
        assert.strictEqual(Ads.isValidAdConfig({ client: '', slot: '' }), false);
    });

    it('should reject malformed ids', () => {
        assert.strictEqual(Ads.isValidAdConfig({ client: 'pub-1234567890123456', slot: '1' }), false);
        assert.strictEqual(Ads.isValidAdConfig({ client: 'ca-pub-123', slot: '1' }), false);
        assert.strictEqual(Ads.isValidAdConfig({ client: 'ca-pub-1234567890123456', slot: 'abc' }), false);
        assert.strictEqual(Ads.isValidAdConfig(null), false);
    });
});

describe('pickAdSize', () => {
    it('should use a leaderboard on wide screens', () => {
        assert.deepStrictEqual(Ads.pickAdSize(1280), { width: 728, height: 90 });
        assert.deepStrictEqual(Ads.pickAdSize(768), { width: 728, height: 90 });
    });

    it('should use a mobile banner on narrow screens', () => {
        assert.deepStrictEqual(Ads.pickAdSize(767), { width: 320, height: 50 });
        assert.deepStrictEqual(Ads.pickAdSize(375), { width: 320, height: 50 });
    });
});

describe('isLocalHost', () => {
    it('should recognise local development hosts', () => {
        assert.strictEqual(Ads.isLocalHost('localhost'), true);
        assert.strictEqual(Ads.isLocalHost('127.0.0.1'), true);
        assert.strictEqual(Ads.isLocalHost('oodle.online'), false);
    });
});

describe('hasValidClient', () => {
    it('should accept a publisher id without a slot', () => {
        assert.strictEqual(Ads.hasValidClient({ client: 'ca-pub-1234567890123456', slot: '' }), true);
    });

    it('should reject a missing or malformed publisher id', () => {
        assert.strictEqual(Ads.hasValidClient({ client: '', slot: '1' }), false);
        assert.strictEqual(Ads.hasValidClient({ client: 'ca-pub-12', slot: '1' }), false);
        assert.strictEqual(Ads.hasValidClient(undefined), false);
    });
});
