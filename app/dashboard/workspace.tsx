'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { request, projectPath, webhookPath, ApiError, type Analytics, type ApiKey, type ChainEvent, type Delivery, type Attempt, type EndpointState, type Monitor, type Page, type Project, type Session } from '@/lib/api';
import { registryPath, demoPath, validRealm } from '@/lib/config';
import { callRealm } from '@/lib/wallet';

const tabs = ['Overview', 'Projects', 'Events', 'Deliveries', 'API keys'] as const;
type Tab = typeof tabs[number];
const statuses = ['PENDING', 'PROCESSING', 'RETRYING', 'SUCCEEDED', 'FAILED', 'CANCELED'];
const date = (value: string) => new Date(value).toLocaleString();
const short = (value: string) => value.length > 22 ? value.slice(0, 10) + '…' + value.slice(-8) : value;
const message = (error: unknown) => error instanceof ApiError && error.status === 401 ? 'Session rejected. Sign out and reconnect your wallet.' : error instanceof Error ? error.message : 'Request failed.';

function useData<T>(path: string | null, token: string, revision: number) {
  const key = JSON.stringify([path, token, revision]);
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>({ key: '' });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    request<T>(path, { token, signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setResult({ key, data });
    }).catch(error => {
      if (!controller.signal.aborted) setResult({ key, error: message(error) });
    });
    return () => controller.abort();
  }, [path, token, key]);
  return result.key === key ? result : { key, data: undefined, error: undefined };
}

function Status({ value }: { value: string }) { return <span className={'status status-' + value.toLowerCase()}>{value}</span>; }
function State({ error, loading, empty, children }: { error?: string; loading: boolean; empty?: string; children: ReactNode }) {
  if (error) return <div className="empty error" role="alert">{error}</div>;
  if (loading) return <div className="empty" role="status">Loading…</div>;
  if (empty) return <div className="empty">{empty}</div>;
  return <>{children}</>;
}
function Panel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="panel"><div className="panel-heading"><h2>{title}</h2>{description && <p>{description}</p>}</div>{children}</section>;
}
function Paginated<T extends { id: string }>({ path, token, revision, render, empty }: { path: string; token: string; revision: number; render: (items: T[]) => ReactNode; empty: string }) {
  const [cursors, setCursors] = useState<(string | null)[]>([null]);
  const cursor = cursors[cursors.length - 1];
  const query = path + (path.includes('?') ? '&' : '?') + new URLSearchParams({ limit: '25', ...(cursor ? { cursor } : {}) });
  const { data, error } = useData<Page<T>>(query, token, revision);
  return <><State error={error} loading={!data && !error} empty={data?.items.length === 0 ? empty : undefined}>{data && render(data.items)}</State><div className="pagination"><button disabled={cursors.length === 1} onClick={() => setCursors(items => items.slice(0, -1))}>Previous</button><span>Page {cursors.length}</span><button disabled={!data?.nextCursor} onClick={() => { if (data?.nextCursor) setCursors(items => [...items, data.nextCursor]); }}>Next</button></div></>;
}

function useMutation(refresh: () => void) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  async function run(task: () => Promise<string | void>) {
    if (busy) return;
    setBusy(true); setError(''); setNotice('');
    try { const text = await task(); setNotice(text || 'Saved.'); refresh(); }
    catch (e) { setError(message(e)); }
    finally { setBusy(false); }
  }
  return { busy, notice, error, run };
}
function Feedback({ notice, error }: { notice: string; error: string }) {
  return <>{notice && <p className="notice" role="status">{notice}</p>}{error && <p className="error" role="alert">{error}</p>}</>;
}
const submitted = (hash: string | null) => 'Transaction submitted' + (hash ? ': ' + hash : '') + '. Refresh after the indexer confirms it.';

export function Workspace({ session, disconnect }: { session: Session; disconnect: () => void }) {
  const [tab, setTab] = useState<Tab>('Overview');
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(r => r + 1);
  return <div className="workspace"><aside className="sidebar"><a href="/" className="brand"><span className="logo">R</span> Relaybase</a><span className="nav-label">WORKSPACE</span><nav aria-label="Workspace navigation">{tabs.map((item, index) => <button key={item} aria-current={tab === item ? 'page' : undefined} className={tab === item ? 'nav active' : 'nav'} onClick={() => setTab(item)}><span className="nav-icon">{['▦', '▤', '⌁', '↗', '⌘'][index]}</span>{item}</button>)}</nav><div className="sidebar-bottom"><span className="network-dot"/> {session.chainId}<p>Testnet workspace</p></div></aside><main className="main"><header className="topbar"><span className="muted">Workspace / {tab}</span><div className="row"><span className="wallet" title={session.address}>{short(session.address)}</span><button onClick={disconnect}>Disconnect</button></div></header><div className="content"><div className="page-heading"><div><span className="eyebrow">RELAYBASE CONSOLE</span><h1>{tab}</h1></div><button onClick={refresh}>↻ Refresh</button></div>{tab === 'Overview' && <Overview session={session} revision={revision} refresh={refresh}/>}{tab === 'Projects' && <Projects session={session} revision={revision} refresh={refresh}/>}{tab === 'Events' && <Events session={session} revision={revision}/>}{tab === 'Deliveries' && <Deliveries session={session} revision={revision} refresh={refresh}/>}{tab === 'API keys' && <Keys session={session} revision={revision} refresh={refresh}/>}</div></main></div>;
}

function Overview({ session, revision, refresh }: { session: Session; revision: number; refresh: () => void }) {
  const [days, setDays] = useState('7');
  const { data, error } = useData<Analytics>('/analytics?days=' + days, session.accessToken, revision);
  const action = useMutation(refresh);
  return <><div className="row spread"><p className="muted">Live delivery metrics from your projects.</p><select aria-label="Analytics range" value={days} onChange={e => setDays(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="1">Last 24 hours</option></select></div><State error={error} loading={!data && !error}>{data && <><div className="metrics">{[['Projects', data.projects], ['Active monitors', data.activeMonitors], ['Matched events', data.matchedEvents], ['Deliveries', data.totalDeliveries], ['Success rate', data.successRate === null ? 'N/A' : (data.successRate * 100).toFixed(1) + '%']].map(([label, value]) => <div className="metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div><Panel title="Delivery outcomes" description="Terminal and in-progress jobs in the selected window.">{statuses.map(status => <div className="bar-row" key={status}><Status value={status}/><div className="bar"><span style={{width: ((data.deliveryStatuses[status as keyof Analytics['deliveryStatuses']] || 0) / Math.max(1,data.totalDeliveries) * 100) + '%'}}/></div><strong>{data.deliveryStatuses[status as keyof Analytics['deliveryStatuses']]}</strong></div>)}</Panel></>}</State><Panel title="Test the pipeline" description="Emit a synthetic on-chain event from the deployed demo realm. Configure a matching monitor and webhook first."><button disabled={action.busy || !validRealm(demoPath)} onClick={() => action.run(async () => submitted(await callRealm(session, 'EmitDemo', ['relaybase_' + Date.now()])))}>Emit demo event</button>{!validRealm(demoPath) && <p className="muted">Demo realm not configured.</p>}<Feedback {...action}/></Panel></>;
}

function Projects({ session, revision, refresh }: { session: Session; revision: number; refresh: () => void }) {
  const [selected, setSelected] = useState<Project | null>(null);
  const [name, setName] = useState('');
  const action = useMutation(refresh);
  return <><Panel title="Register a project" description="Projects are registered on chain with your wallet."><form className="form-row" onSubmit={(e: FormEvent) => { e.preventDefault(); action.run(async () => { const hash = await callRealm(session, 'RegisterProject', [name.trim()]); setName(''); return submitted(hash); }); }}><label>Project name<input required maxLength={80} pattern="[A-Za-z0-9 _.\-]+" value={name} onChange={e => setName(e.target.value)} placeholder="My application"/></label><button className="primary" disabled={action.busy || !validRealm(registryPath)}>Register project</button></form>{!validRealm(registryPath) && <p className="muted">Registry realm not configured.</p>}<Feedback {...action}/></Panel><Panel title="Your projects"><Paginated<Project> path="/projects" token={session.accessToken} revision={revision} empty="No indexed projects yet. Register a project and refresh after confirmation." render={items => <div className="table-wrap"><table><thead><tr><th>Name</th><th>On-chain ID</th><th>Monitors</th><th>Status</th><th/></tr></thead><tbody>{items.map(p => <tr key={p.id}><td>{p.name}</td><td className="mono">{p.onchainId}</td><td>{p._count.monitors}</td><td><Status value={p.active ? 'ACTIVE' : 'PAUSED'}/></td><td><button onClick={() => setSelected(p)}>Manage</button></td></tr>)}</tbody></table></div>}/></Panel>{selected && <Monitors key={selected.id} project={selected} session={session} revision={revision} refresh={refresh}/>}</>;
}

function Monitors({ project, session, revision, refresh }: { project: Project; session: Session; revision: number; refresh: () => void }) {
  const [realm, setRealm] = useState(demoPath);
  const [eventType, setEventType] = useState('DemoEvent');
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<Monitor | null>(null);
  const action = useMutation(refresh);
  return <Panel title={project.name + ' / monitors'} description="Monitor configuration is authoritative on chain. Endpoint URLs stay private."><form className="form-row" onSubmit={e => {e.preventDefault(); action.run(async () => submitted(await callRealm(session,'CreateMonitor',[project.onchainId,realm.trim(),eventType.trim()])));}}><label>Target realm<input value={realm} required maxLength={200} onChange={e => setRealm(e.target.value)} placeholder="gno.land/r/…"/></label><label>Event type<input value={eventType} required maxLength={64} pattern="[A-Za-z][A-Za-z0-9_]*" onChange={e => setEventType(e.target.value)}/></label><button className="primary" disabled={action.busy || !validRealm(realm) || project.registryPath !== registryPath}>Create monitor</button></form><Feedback {...action}/><Paginated<Monitor> path={projectPath(project.id) + '/monitors'} token={session.accessToken} revision={revision} empty="No indexed monitors for this project." render={items => <div className="table-wrap"><table><thead><tr><th>Event</th><th>Realm</th><th>Version</th><th>Status</th><th>Actions</th></tr></thead><tbody>{items.map(m => <tr key={m.id}><td>{m.eventType}</td><td className="mono">{m.realmPath}</td><td>{m.version}</td><td><Status value={m.status}/></td><td><div className="row"><button onClick={() => setSelected(m.id)}>Webhook</button>{m.status !== 'DELETED' && <><button disabled={action.busy || project.registryPath !== registryPath} onClick={() => setEditing(m)}>Edit</button><button disabled={action.busy || project.registryPath !== registryPath} onClick={() => action.run(async () => submitted(await callRealm(session,m.status === 'ACTIVE' ? 'PauseMonitor' : 'ResumeMonitor',[project.onchainId,m.onchainId])))}>{m.status === 'ACTIVE' ? 'Pause' : 'Resume'}</button><button disabled={action.busy || project.registryPath !== registryPath} onClick={() => {if(window.confirm('Delete this monitor permanently on chain?')) action.run(async () => submitted(await callRealm(session,'DeleteMonitor',[project.onchainId,m.onchainId])));}}>Delete</button></>}</div></td></tr>)}</tbody></table></div>}/>{editing && <MonitorEditor key={editing.id} monitor={editing} project={project} session={session} refresh={refresh} close={() => setEditing(null)}/>}{selected && <EndpointEditor key={selected} project={project.id} monitor={selected} session={session} revision={revision} refresh={refresh}/>}</Panel>;
}

function MonitorEditor({ monitor, project, session, refresh, close }: { monitor: Monitor; project: Project; session: Session; refresh: () => void; close: () => void }) {
  const [realm, setRealm] = useState(monitor.realmPath);
  const [eventType, setEventType] = useState(monitor.eventType);
  const action = useMutation(refresh);
  return <div className="subpanel"><h3>Update monitor {monitor.onchainId}</h3><p className="muted">Changing the monitor increments its registry version. Older pending deliveries may be canceled.</p><form className="form-row" onSubmit={e => {e.preventDefault();action.run(async () => submitted(await callRealm(session,'UpdateMonitor',[project.onchainId,monitor.onchainId,realm.trim(),eventType.trim()])));}}><label>Target realm<input required maxLength={200} value={realm} onChange={e => setRealm(e.target.value)}/></label><label>Event type<input required maxLength={64} pattern="[A-Za-z][A-Za-z0-9_]*" value={eventType} onChange={e => setEventType(e.target.value)}/></label><button className="primary" disabled={action.busy || !validRealm(realm) || project.registryPath !== registryPath || (realm === monitor.realmPath && eventType === monitor.eventType)}>Update on chain</button><button type="button" onClick={close}>Close</button></form><Feedback {...action}/></div>;
}

function EndpointEditor({ project, monitor, session, revision, refresh }: { project: string; monitor: string; session: Session; revision: number; refresh: () => void }) {
  const path = webhookPath(project, monitor);
  const { data, error } = useData<EndpointState>(path, session.accessToken, revision);
  const [url, setUrl] = useState('');
  const [secret, setSecret] = useState('');
  const action = useMutation(refresh);
  return <div className="subpanel"><h3>Webhook endpoint</h3><State error={error} loading={!data && !error}>{data && <p>Endpoint: {data.configured ? data.endpoint?.enabled ? 'Enabled' : 'Disabled' : 'Not configured'}</p>}</State><form className="form-row" onSubmit={e => { e.preventDefault(); if(data?.configured && !window.confirm('Replace the endpoint and rotate its signing secret? Pending deliveries may be canceled.'))return; setSecret('');action.run(async () => {const r = await request<{ signingSecret: string }>(path,{token:session.accessToken,method:'PUT',body:{url}});setSecret(r.signingSecret);setUrl('');return 'Endpoint saved.';});}}><label>HTTPS destination<input type="url" required value={url} onChange={e => setUrl(e.target.value)} placeholder="https://example.com/webhook"/></label><button className="primary" disabled={action.busy || !data || !url.startsWith('https://')}>Save endpoint</button><button type="button" disabled={action.busy || !data?.endpoint?.enabled} onClick={() => { if(window.confirm('Disable webhook delivery?')){setSecret('');action.run(async () => {await request(path,{token:session.accessToken,method:'DELETE'});return 'Endpoint disabled.';});}}}>Disable</button></form><Feedback {...action}/>{secret && <div className="secret"><strong>Save this signing secret now. It is only shown once.</strong><code>{secret}</code><button onClick={() => setSecret('')}>Hide secret</button></div>}</div>;
}

function Events({ session, revision }: { session: Session; revision: number }) {
  const [event, setEvent] = useState<ChainEvent | null>(null);
  return <Panel title="Matched events" description="Only events matched to deliveries visible to your wallet."><Paginated<ChainEvent> path="/events" token={session.accessToken} revision={revision} empty="No matched events yet." render={items => <div className="table-wrap"><table><thead><tr><th>Event type</th><th>Realm</th><th>Block</th><th>Observed</th><th/></tr></thead><tbody>{items.map(item => <tr key={item.id}><td>{item.eventType}</td><td className="mono">{item.realmPath}</td><td>{item.blockHeight}</td><td>{date(item.observedAt)}</td><td><button onClick={() => setEvent(item)}>Inspect</button></td></tr>)}</tbody></table></div>}/>{event && <div className="subpanel"><h3>{event.eventType}</h3><p className="mono">Transaction: {event.txHash}</p><pre>{JSON.stringify(event.attributes,null,2)}</pre><button onClick={() => setEvent(null)}>Close</button></div>}</Panel>;
}

function Deliveries({ session, revision, refresh }: { session: Session; revision: number; refresh: () => void }) {
  const [status, setStatus] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const path = status ? '/deliveries?status=' + status : '/deliveries';
  return <><Panel title="Delivery history"><label className="filter">Filter status<select value={status} onChange={e => {setStatus(e.target.value);setSelected(null);}}><option value="">All statuses</option>{statuses.map(s => <option key={s}>{s}</option>)}</select></label><Paginated<Delivery> key={path} path={path} token={session.accessToken} revision={revision} empty="No deliveries in this view." render={items => <div className="table-wrap"><table><thead><tr><th>Delivery</th><th>Event</th><th>Status</th><th>Attempts</th><th>Created</th><th/></tr></thead><tbody>{items.map(d => <tr key={d.id}><td className="mono">{short(d.id)}</td><td>{d.event.eventType}</td><td><Status value={d.status}/></td><td>{d.attemptCount}</td><td>{date(d.createdAt)}</td><td><button onClick={() => setSelected(d.id)}>Details</button></td></tr>)}</tbody></table></div>}/></Panel>{selected && <DeliveryDetail key={selected} id={selected} session={session} revision={revision} refresh={refresh}/>}</>;
}
function DeliveryDetail({ id, session, revision, refresh }: { id: string; session: Session; revision: number; refresh: () => void }) {
  const { data, error } = useData<Delivery & {attempts:Attempt[]}>('/deliveries/' + encodeURIComponent(id),session.accessToken,revision);
  const [replayKey, setReplayKey] = useState<string | null>(null);
  const action = useMutation(refresh);
  return <Panel title="Delivery details"><State error={error} loading={!data && !error}>{data && <><p className="mono">{id}</p><Status value={data.status}/><pre>{JSON.stringify(data.event.attributes,null,2)}</pre><div className="table-wrap"><table><thead><tr><th>Attempt</th><th>HTTP code</th><th>Error</th><th>Duration</th></tr></thead><tbody>{data.attempts.map(a => <tr key={a.id}><td>{a.number}</td><td>{a.responseCode ?? 'N/A'}</td><td>{a.errorCode ?? 'None'}</td><td>{a.durationMs === null ? 'N/A' : a.durationMs + ' ms'}</td></tr>)}</tbody></table></div><button disabled={action.busy || !['FAILED','SUCCEEDED'].includes(data.status)} onClick={() => {if(!window.confirm('Replay this delivery? The receiver may process the event again.'))return;const key = replayKey ?? crypto.randomUUID();setReplayKey(key);action.run(async () => {const r=await request<{id:string}>('/deliveries/' + encodeURIComponent(id) + '/replay',{token:session.accessToken,method:'POST',idempotencyKey:key});setReplayKey(null);return 'Replay queued: ' + r.id;});}}>Replay delivery</button><Feedback {...action}/></>}</State></Panel>;
}

function Keys({ session, revision, refresh }: { session: Session; revision: number; refresh: () => void }) {
  const [project, setProject] = useState('');
  return <><Panel title="Select project" description="API keys are scoped to read-only machine access."><Paginated<Project> path="/projects" token={session.accessToken} revision={revision} empty="Register a project first." render={items => <div className="row wrap">{items.map(p => <button key={p.id} className={project === p.id ? 'primary' : ''} onClick={() => setProject(p.id)}>{p.name}</button>)}</div>}/></Panel>{project && <KeyManager key={project} project={project} session={session} revision={revision} refresh={refresh}/>}</>;
}
function KeyManager({ project, session, revision, refresh }: { project: string; session: Session; revision: number; refresh: () => void }) {
  const path = projectPath(project) + '/api-keys';
  const [name, setName] = useState('');
  const [days, setDays] = useState('30');
  const [secret, setSecret] = useState('');
  const action = useMutation(refresh);
  return <Panel title="Project API keys"><form className="form-row" onSubmit={e => {e.preventDefault();setSecret('');action.run(async () => {const r=await request<{token:string}>(path,{token:session.accessToken,method:'POST',body:{name:name.trim(),expiresInDays:Number(days)}});setSecret(r.token);setName('');return 'API key created.';});}}><label>Key name<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} placeholder="Backend service"/></label><label>Expires in days<input type="number" min={1} max={90} required value={days} onChange={e => setDays(e.target.value)}/></label><button className="primary" disabled={action.busy}>Create key</button></form><Feedback {...action}/>{secret && <div className="secret"><strong>Store this key securely. It will not be shown again.</strong><code>{secret}</code><button onClick={() => setSecret('')}>Hide key</button></div>}<Paginated<ApiKey> path={path} token={session.accessToken} revision={revision} empty="No API keys yet." render={items => <div className="table-wrap"><table><thead><tr><th>Name</th><th>Prefix</th><th>Expires</th><th>Status</th><th/></tr></thead><tbody>{items.map(k => <tr key={k.id}><td>{k.name}</td><td className="mono">{k.prefix}…</td><td>{date(k.expiresAt)}</td><td><Status value={k.revokedAt ? 'REVOKED' : Date.parse(k.expiresAt) <= Date.now() ? 'EXPIRED' : 'ACTIVE'}/></td><td><button disabled={action.busy || Boolean(k.revokedAt)} onClick={() => {if(window.confirm('Revoke this API key?'))action.run(async () => {await request(path+'/'+encodeURIComponent(k.id),{token:session.accessToken,method:'DELETE'});return 'Key revoked.';});}}>Revoke</button></td></tr>)}</tbody></table></div>}/></Panel>;
}
