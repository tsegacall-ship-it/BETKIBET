const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const {
    verifyTelegramLoginPayload,
    verifyTelegramMiniAppData
} = require('../api/account-auth-config');

const botToken = 'test-bot-token-not-for-production';

function signLoginWidget(payload) {
    const checkString = Object.keys(payload).sort().map(key => `${key}=${payload[key]}`).join('\n');
    const secret = crypto.createHash('sha256').update(botToken).digest();
    return {
        ...payload,
        hash: crypto.createHmac('sha256', secret).update(checkString).digest('hex')
    };
}

function signMiniAppData(params) {
    const checkString = Array.from(params.entries()).sort(([left], [right]) => left.localeCompare(right))
        .map(([key, value]) => `${key}=${value}`).join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    params.set('hash', crypto.createHmac('sha256', secret).update(checkString).digest('hex'));
    return params.toString();
}

test('Telegram Login Widget signatures are verified and stale payloads are rejected', () => {
    const payload = signLoginWidget({
        id: '123456789',
        first_name: 'Test',
        auth_date: String(Math.floor(Date.now() / 1000))
    });
    assert.equal(verifyTelegramLoginPayload(payload, botToken), true);
    assert.equal(verifyTelegramLoginPayload({ ...payload, first_name: 'Changed' }, botToken), false);

    const stale = signLoginWidget({ id: '123456789', first_name: 'Test', auth_date: '1' });
    assert.equal(verifyTelegramLoginPayload(stale, botToken), false);
});

test('Telegram Mini App initData requires a valid fresh signature', () => {
    const params = new URLSearchParams({
        auth_date: String(Math.floor(Date.now() / 1000)),
        query_id: 'sample-query',
        user: JSON.stringify({ id: 987654321, first_name: 'Mini' })
    });
    const validData = signMiniAppData(params);
    assert.equal(verifyTelegramMiniAppData(validData, botToken).id, 987654321);

    const tampered = new URLSearchParams(validData);
    tampered.set('user', JSON.stringify({ id: 123, first_name: 'Changed' }));
    assert.equal(verifyTelegramMiniAppData(tampered.toString(), botToken), null);
});
