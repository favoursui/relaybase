'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { request, type Session } from '@/lib/api';
import { chainId } from '@/lib/config';
import { login } from '@/lib/wallet';
import { Workspace } from './workspace';

export default function Dashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => { setSession(null); setError('Session expired. Connect again.'); }, Math.max(0, Date.parse(session.expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [session]);

  async function connect() {
    setBusy(true); setError('');
    try { setSession(await login()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Wallet connection failed.'); }
    finally { setBusy(false); }
  }
  async function disconnect() {
    if (!session) return;
    setSession(null);
    try { await request('/auth/logout', { token: session.accessToken, method: 'POST' }); }
    catch { setError('Local session cleared. Server revocation could not be confirmed.'); }
  }

  if (session) return <Workspace key={session.accessToken} session={session} disconnect={disconnect}/>;
  return <main className="login"><Link href="/" className="brand"><span className="logo">R</span> Relaybase</Link><section className="login-card"><span className="eyebrow">DEVELOPER WORKSPACE / {chainId}</span><h1>Welcome to Relaybase</h1><p>Connect your Adena wallet to manage projects, event monitors and webhook deliveries. Signing in does not send a transaction.</p><button className="primary" disabled={busy} onClick={connect}>{busy ? 'Waiting for wallet…' : 'Connect Adena'}</button>{error && <p className="error" role="alert">{error}</p>}<a className="muted" href="https://adena.app/" target="_blank" rel="noreferrer">Get Adena ↗</a></section></main>;
}
