import Link from 'next/link';

export default function Home() {
  return <main className="landing"><span className="eyebrow">RELAYBASE / GNO.LAND</span><h1>On-chain events.<br/>Delivered anywhere.</h1><p>Monitor Gno realms and deliver signed webhooks to your applications.</p><Link className="button" href="/dashboard">Open dashboard</Link></main>;
}
