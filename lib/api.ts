import { apiOrigin } from './config';

export interface Page<T> { items: T[]; nextCursor: string | null }
export interface Identity { address: string; chainId: string }
export interface Session extends Identity { accessToken: string; expiresAt: string; tokenType: string }
export interface Challenge { challengeId: string; chainId: string; message: string; expiresAt: string }
export interface Project { id: string; ownerAddress: string; name: string; onchainId: string; registryPath: string; active: boolean; _count: { monitors: number } }
export interface Monitor { id: string; projectId: string; onchainId: string; realmPath: string; eventType: string; version: number; status: 'ACTIVE' | 'PAUSED' | 'DELETED' }
export interface ChainEvent { id: string; chainId: string; eventIndex: number; txHash: string; blockHeight: string; realmPath: string; eventType: string; attributes: unknown; observedAt: string }
export type DeliveryStatus = 'PENDING' | 'PROCESSING' | 'RETRYING' | 'SUCCEEDED' | 'FAILED' | 'CANCELED';
export interface Delivery { id: string; status: DeliveryStatus; attemptCount: number; event: ChainEvent; createdAt: string; replayOfId: string | null; endpoint: { monitorId: string }; nextAttemptAt: string }
export interface Attempt { id: string; number: number; responseCode: number | null; errorCode: string | null; durationMs: number | null; startedAt: string }
export interface Analytics { projects: number; activeMonitors: number; matchedEvents: number; totalDeliveries: number; successRate: number | null; deliveryStatuses: Record<DeliveryStatus, number> }
export interface Endpoint { id: string; enabled: boolean; updatedAt: string }
export interface EndpointState { configured: boolean; endpoint: Endpoint | null }
export interface ApiKey { id: string; name: string; prefix: string; expiresAt: string; revokedAt: string | null }

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export async function request<T>(path: string, options: { token?: string; method?: string; body?: unknown; idempotencyKey?: string; signal?: AbortSignal } = {}): Promise<T> {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) throw new Error('Invalid API route.');
  const headers = new Headers({ Accept: 'application/json' });
  if (options.token) headers.set('Authorization', 'Bearer ' + options.token);
  if (options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (options.idempotencyKey) headers.set('Idempotency-Key', options.idempotencyKey);
  const response = await fetch(apiOrigin() + '/api/v1' + path, {
    method: options.method ?? 'GET', headers, body: options.body === undefined ? undefined : JSON.stringify(options.body),
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal: options.signal,
  }).catch((error: unknown) => {
    if (options.signal?.aborted || !(error instanceof TypeError)) throw error;
    throw new ApiError(0, 'Could not reach the Relaybase API. Check your connection and try again.');
  });
  if (!response) throw new ApiError(0, 'No response from the Relaybase API. Please try again.');
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const message = body && typeof body === 'object' && 'message' in body && typeof body.message === 'string' ? body.message : 'Request failed (' + response.status + ')';
    throw new ApiError(response.status, message);
  }
  return response.status === 204 ? undefined as T : await response.json() as T;
}

export function listPath(path: string, cursor?: string | null, filters: Record<string, string> = {}) {
  const query = new URLSearchParams({ limit: '25', ...filters });
  if (cursor) query.set('cursor', cursor);
  return path + '?' + query.toString();
}

export const projectPath = (id: string) => '/projects/' + encodeURIComponent(id);
export const webhookPath = (project: string, monitor: string) => projectPath(project) + '/monitors/' + encodeURIComponent(monitor) + '/webhook';

export function deliveryPayload(delivery: Delivery) {
  const e = delivery.event;
  return {
    id: e.id,
    deliveryId: delivery.id,
    chainId: e.chainId,
    transactionHash: e.txHash,
    eventIndex: e.eventIndex,
    blockHeight: e.blockHeight,
    realmPath: e.realmPath,
    eventType: e.eventType,
    attributes: e.attributes,
  };
}
