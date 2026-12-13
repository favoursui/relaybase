import assert from 'node:assert/strict';
import { test } from 'node:test';
import { listPath, webhookPath } from './api';
import { validRealm } from './config';

test('encodes filters and cursor without changing the route', () => {
  assert.equal(listPath('/events', 'a&b', { projectId: 'c/d' }), '/events?limit=25&projectId=c%2Fd&cursor=a%26b');
  assert.equal(webhookPath('a/b', 'x?y'), '/projects/a%2Fb/monitors/x%3Fy/webhook');
});
test('rejects placeholder or malformed realm paths', () => {
  assert.equal(validRealm(''), false);
  assert.equal(validRealm('https://example.com'), false);
  assert.equal(validRealm('gno.land/r/example/demo'), true);
});

test('delivery inspector uses the signed wire payload and preserves the decimal block height', async () => {
  const { deliveryPayload } = await import('./api');
  const { PAYLOAD } = await import('./snippets');
  const example = JSON.parse(PAYLOAD);
  const height = '9007199254740993';
  const payload = deliveryPayload({
    id: example.deliveryId, status: 'SUCCEEDED', attemptCount: 1, replayOfId: null, createdAt: '',
    endpoint: { monitorId: 'monitor-1' }, nextAttemptAt: '2026-01-01T00:00:00Z',
    event: {
      id: example.id, chainId: example.chainId, txHash: example.transactionHash, eventIndex: example.eventIndex,
      realmPath: example.realmPath, eventType: example.eventType, attributes: example.attributes,
      blockHeight: height, observedAt: '',
    },
  });
  assert.deepEqual(payload, { ...example, blockHeight: height });
});
