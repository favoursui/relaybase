import { chainId, registryPath, demoPath, validRealm } from './config';
import { request, type Challenge, type Session, type Identity } from './api';

type WalletResponse<T> = { status: string; type?: string; message?: string; data?: T };
type Account = { address: string; chainId: string };
type Proof = { signature: { pubKey: { value: string }; signature: string } };
type Transaction = { messages: { type: string; value: { caller: string; send: string; pkg_path: string; func: string; args: string[] } }[] };
interface Adena {
  AddEstablish(name: string, chainIds?: string | string[]): Promise<WalletResponse<unknown>>;
  GetAccount(): Promise<WalletResponse<Account>>;
  SignArbitrary?(input: { signer: string; data: string; purpose: string }): Promise<WalletResponse<Proof>>;
  DoContract(input: Transaction): Promise<WalletResponse<{ hash?: string }>>;
}
declare global { interface Window { adena?: Adena } }

function wallet() {
  if (!window.adena) throw new Error('Install Adena and open Relaybase in the browser extension environment.');
  return window.adena;
}
function unwrap<T>(response: WalletResponse<T>): T {
  if (response.status !== 'success' || response.data === undefined) throw new Error(response.message || 'Wallet request was not approved.');
  return response.data;
}
export async function currentAccount() {
  const account = unwrap(await wallet().GetAccount());
  if (!/^g1[023456789acdefghjklmnpqrstuvwxyz]{38}$/.test(account.address) || account.chainId !== chainId) throw new Error('Switch Adena to ' + chainId + ' and try again.');
  return account;
}
export async function login(): Promise<Session> {
  const extension = wallet();
  if (!extension.SignArbitrary) throw new Error('This Adena version does not support arbitrary message signing. Update your wallet.');
  try {
    const connection = await extension.AddEstablish('Relaybase', chainId);
    if (connection.status !== 'success' && connection.type !== 'ALREADY_CONNECTED') {
      throw new Error(connection.message || 'Wallet connection was not approved.');
    }
  } catch (error) {
    if (!error || typeof error !== 'object' || !('type' in error) || error.type !== 'ALREADY_CONNECTED') throw error;
  }
  const account = await currentAccount();
  const challenge = await request<Challenge>('/auth/challenge', { method: 'POST', body: { address: account.address } });
  if (challenge.chainId !== account.chainId) throw new Error('Wallet and backend networks do not match.');
  const proof = unwrap(await extension.SignArbitrary({ signer: account.address, data: challenge.message, purpose: 'auth/SignIn' }));
  const after = await currentAccount();
  if (after.address !== account.address) throw new Error('Wallet changed during sign-in.');
  const session = await request<Session>('/auth/verify', { method: 'POST', body: { challengeId: challenge.challengeId, publicKey: proof.signature.pubKey.value, signature: proof.signature.signature } });
  if (session.address !== account.address || session.chainId !== account.chainId) throw new Error('Unexpected session identity.');
  return session;
}

type RegistryMethod = 'RegisterProject' | 'CreateMonitor' | 'UpdateMonitor' | 'PauseMonitor' | 'ResumeMonitor' | 'DeleteMonitor';
export async function callRealm(identity: Identity, method: RegistryMethod | 'EmitDemo', args: string[]) {
  const path = method === 'EmitDemo' ? demoPath : registryPath;
  if (!validRealm(path)) throw new Error('The deployed realm has not been configured.');
  const account = await currentAccount();
  if (account.address !== identity.address || account.chainId !== identity.chainId) throw new Error('Wallet changed. Sign in again.');
  const result = unwrap(await wallet().DoContract({
    messages: [{ type: '/vm.m_call', value: { caller: account.address, send: '', pkg_path: path, func: method, args } }],
  }));
  if (typeof result.hash !== 'string' || !result.hash) throw new Error('Wallet returned no transaction hash. Check your wallet history before retrying.');
  return result.hash;
}
