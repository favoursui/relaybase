export function apiOrigin() {
  const raw = process.env.NEXT_PUBLIC_API_ORIGIN ?? 'http://localhost:3001';
  const url = new URL(raw);
  if (url.origin !== raw || (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))) {
    throw new Error('Configure a valid HTTPS API origin.');
  }
  return url.origin;
}

export const chainId = process.env.NEXT_PUBLIC_GNO_CHAIN_ID || 'onyx-1';
export const registryPath = process.env.NEXT_PUBLIC_REGISTRY_PATH || '';
export const demoPath = process.env.NEXT_PUBLIC_DEMO_PATH || '';
export const validRealm = (value: string) => /^gno\.land\/r\/[a-z0-9_]+(?:\/[a-z0-9_]+)+$/.test(value) && value.length <= 200;
export function transactionGas() {
  const gasFee = Number(process.env.NEXT_PUBLIC_GAS_FEE);
  const gasWanted = Number(process.env.NEXT_PUBLIC_GAS_WANTED);
  if (!Number.isSafeInteger(gasFee) || gasFee <= 0 || !Number.isSafeInteger(gasWanted) || gasWanted <= 0) {
    throw new Error('Transaction fees and gas limits have not been configured.');
  }
  return { gasFee, gasWanted };
}
