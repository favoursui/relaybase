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
