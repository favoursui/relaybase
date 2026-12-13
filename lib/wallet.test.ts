import assert from 'node:assert/strict';
import { test } from 'node:test';
import { login, callRealm } from './wallet';
import { chainId } from './config';

const address = 'g1jg8mtutu9khhfwc4nxmuhcpftf0pajdhfvsqf5';
const other = 'g1vcq3xd966wryuk9pmgfy7r2c8r02sm957zv9en';
const success = <T>(data: T) => ({ status: 'success', data });

const alreadyConnected = { status: 'failure', code: 4001, type: 'ALREADY_CONNECTED', message: 'The account is already connected to this website.' };
for (const [scenario, establish] of [
  ['after first connection', () => success({})],
  ['when Adena reports an existing connection', () => alreadyConnected],
  ['when Adena rejects with an existing connection', () => Promise.reject(alreadyConnected)],
] as const) {
  test('login signs the server challenge '+scenario, async (t) => {
    const calls: unknown[] = [];
    const fake = {
      AddEstablish: async (...args: unknown[]) => { calls.push(args); return establish(); },
      GetAccount: async () => success({ address, chainId }),
      SignArbitrary: async (input: unknown) => { calls.push(input); return success({ signature: { pubKey: { value: 'pub' }, signature: 'sig' } }); },
    };
    const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
    Object.defineProperty(globalThis, 'window', { configurable: true, value: { adena: fake } });
    t.after(() => { if (previous) Object.defineProperty(globalThis, 'window', previous); else Reflect.deleteProperty(globalThis, 'window'); });
    t.mock.method(globalThis, 'fetch', async (url: string, options: RequestInit) => {
      const path = new URL(url).pathname;
      if (path.endsWith('/challenge')) {
        assert.deepEqual(JSON.parse(String(options.body)), { address });
        return Response.json({ challengeId: 'challenge', chainId, message: 'server nonce', expiresAt: '2099-01-01T00:00:00Z' });
      }
      assert.ok(path.endsWith('/verify'));
      assert.deepEqual(JSON.parse(String(options.body)), { challengeId: 'challenge', publicKey: 'pub', signature: 'sig' });
      return Response.json({ address, chainId, accessToken: 'test-token', tokenType: 'Bearer', expiresAt: '2099-01-01T00:00:00Z' });
    });
    const result = await login();
    assert.equal(result.address, address);
    assert.deepEqual(calls, [['Relaybase', chainId], { signer: address, data: 'server nonce', purpose: 'auth/SignIn' }]);
  });
}

test('login refuses a wallet switch during signature approval', async (t) => {
  let reads = 0;
  let verifyCalled = false;
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { adena: {
    AddEstablish: async () => success({}),
    GetAccount: async () => success({ address: ++reads === 1 ? address : other, chainId }),
    SignArbitrary: async () => success({ signature: { pubKey: { value: 'pub' }, signature: 'sig' } }),
  } } });
  t.after(() => { if (previous) Object.defineProperty(globalThis, 'window', previous); else Reflect.deleteProperty(globalThis, 'window'); });
  t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.endsWith('/verify')) verifyCalled = true;
    return Response.json({ challengeId: 'challenge', chainId, message: 'server nonce', expiresAt: '2099-01-01T00:00:00Z' });
  });
  await assert.rejects(login(), /Wallet changed/);
  assert.equal(verifyCalled, false);
});

test('realm calls fail closed when deployment paths are missing', async () => {
  if (!process.env.NEXT_PUBLIC_REGISTRY_PATH) {
    await assert.rejects(callRealm({ address, chainId }, 'RegisterProject', ['Example']), /not been configured/);
  }
});
