export const VERIFY_NODE = String.raw`import { createHmac, timingSafeEqual } from 'node:crypto';

export function verifyRelaybase({ headers, body, secret, now = Math.floor(Date.now() / 1000), tolerance = 300 }) {
  const id = headers['x-relaybase-delivery-id'];
  const timestamp = headers['x-relaybase-timestamp'];
  const signature = headers['x-relaybase-signature'];
  if (typeof id !== 'string' || !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
      || typeof timestamp !== 'string' || !/^[1-9][0-9]{0,15}$/.test(timestamp)
      || typeof signature !== 'string' || !/^v1=[a-f0-9]{64}$/.test(signature)
      || typeof secret !== 'string' || !Buffer.isBuffer(body)) return false;
  const seconds = Number(timestamp);
  if (!Number.isSafeInteger(seconds) || Math.abs(now - seconds) > tolerance) return false;
  const key = Buffer.from(secret, 'base64url');
  if (key.length !== 32 || key.toString('base64url') !== secret) return false;
  const expected = createHmac('sha256', key).update(id + '.' + timestamp + '.').update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature.slice(3), 'hex'));
}`;

export const PAYLOAD = `{
  "id": "c6b0a620-9e71-476d-ab0e-c493d16ba68f",
  "deliveryId": "d09b9814-5286-4d53-8cf4-58bd2fa18eaa",
  "chainId": "onyx-1",
  "transactionHash": "78E1B4DC9CCA49300B4DECFAB87E96ACCC56F092981CF529BF924F6DA1A01CD3",
  "eventIndex": 0,
  "blockHeight": "1284551",
  "realmPath": "gno.land/r/example/demo",
  "eventType": "DemoEvent",
  "attributes": [
    {
      "key": "reference",
      "value": "order-42"
    }
  ]
}`;
