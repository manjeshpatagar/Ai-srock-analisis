'use client';

import { useCallback, useEffect, useState } from 'react';

type Recommendation = { symbol:string; signal:string; aiScore:number; confidence:number; risk:number; trend:string; currentPrice:number; volumeRatio:number; entryPrice:number; stopLoss:number; targets:number[]; expectedRewardPercent:number };
type Scan = { asOf:string; universeSize:number; topBuy:Recommendation[]; topSell:Recommendation[]; watchlist:Recommendation[]; disclaimer:string };
type MarketDataStatus = { connected:boolean; lastMessageAt:string|null; lastError:string|null };
const api = process.env.NEXT_PUBLIC_API_URL ?? '/api';
const nav = ['Dashboard', 'Market Scanner', 'Top Buy', 'Top Sell', 'Watchlist', 'Portfolio', 'Settings'];

function money(value:number) { return new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(value); }
function RecommendationTable({ title, rows, tone }:{title:string;rows:Recommendation[];tone:'buy'|'sell'}) {
  return <section className={`recommendation ${tone}`}><div className="section-head"><div><p className="eyebrow">AI RANKED PICKS</p><h2>{title}</h2></div><button className="text-button">View all →</button></div>
    <div className="recommendation-list">{rows.map((stock,index)=><article className="stock-row" key={`${tone}-${stock.symbol}`}><div className="rank">{String(index+1).padStart(2,'0')}</div><div className="company"><strong>{stock.symbol}</strong><span>NSE · {stock.trend}</span></div><div><span className="label">PRICE</span><strong>{money(stock.currentPrice)}</strong></div><div><span className="label">AI SCORE</span><strong>{stock.aiScore}<small>/100</small></strong></div><div><span className="label">CONFIDENCE</span><strong>{stock.confidence}%</strong><div className="meter"><i style={{width:`${stock.confidence}%`}}/></div></div><div className="targets"><span className="label">ENTRY / SL</span><strong>{money(stock.entryPrice)} <em>/ {money(stock.stopLoss)}</em></strong></div><div className="target"><span className="label">TARGET 1</span><strong>{money(stock.targets[0])}</strong></div><button className={`signal ${tone}`}>{stock.signal}</button></article>)}</div>
  </section>
}

export default function Dashboard() {
  const [active,setActive]=useState('Dashboard'); const [scan,setScan]=useState<Scan|null>(null); const [loading,setLoading]=useState(false); const [live,setLive]=useState(false); const [connectionError,setConnectionError]=useState<string|null>(null);
  const runScan=useCallback(async()=>{setLoading(true); try {
    const statusResponse=await fetch(`${api}/market-data/status`);
    if(!statusResponse.ok) throw new Error(`Market-data status returned ${statusResponse.status}`);
    let status=await statusResponse.json() as MarketDataStatus;
    if(!status.connected) {
      const connectResponse=await fetch(`${api}/market-data/connect`,{method:'POST'});
      if(!connectResponse.ok) { const body=await connectResponse.json().catch(()=>null) as {message?:string}|null; throw new Error(body?.message ?? `Market-data connect returned ${connectResponse.status}`); }
      status=await connectResponse.json() as MarketDataStatus;
    }
    const res=await fetch(`${api}/scanner/run`,{method:'POST'});
    if(!res.ok) throw new Error(`Scanner returned ${res.status}`);
    const nextScan=await res.json() as Scan;
    setScan(nextScan);
    setLive(status.connected && nextScan.universeSize>0);
    setConnectionError(nextScan.universeSize>0?null:'Upstox is connected, but the initial tick snapshot has not arrived yet. Wait a few seconds and run the scanner again.');
  } catch(error) { setLive(false); setConnectionError(error instanceof Error?error.message:`Live scanner unavailable at ${api}.`); } finally {setLoading(false)} },[]);
  useEffect(()=>{void runScan()},[runScan]);
  const buys=scan?.topBuy ?? []; const sells=scan?.topSell ?? []; const liveRows=[...buys,...sells,...(scan?.watchlist ?? [])];
  return <main className="shell"><aside><div className="brand"><span>◈</span><b>ASTRA</b><small>AI STOCK ANALYSIS</small></div><nav>{nav.map(item=><button key={item} onClick={()=>setActive(item)} className={active===item?'active':''}><span>{['◫','⌁','↗','↘','☆','◉','⚙'][nav.indexOf(item)]}</span>{item}</button>)}</nav><div className="sidebar-note"><span className="status-dot"/> Market data <b>{live?'LIVE':'OFFLINE'}</b><small>Analysis only · No orders</small></div></aside>
    <div className="content"><header><div><p className="eyebrow">LIVE UPSTOX MARKET DATA</p><h1>Good evening, Ganesh <span>↗</span></h1></div><div className="header-actions"><span className="live"><i/> {live?'LIVE MARKET':'MARKET OFFLINE'}</span><button className="scan" onClick={runScan} disabled={loading}>{loading?'Scanning…':'Run scanner'}</button><button className="avatar">G</button></div></header>
      {connectionError && <div className="connection-warning"><b>Live data unavailable.</b> {connectionError}</div>}
      <section className="market-cards">{liveRows.slice(0,5).map((stock)=><article className="market-card" key={stock.symbol}><span>{stock.symbol}</span><b>{money(stock.currentPrice)}</b><small className={stock.signal==='SELL'?'negative':'positive'}>{stock.signal} · {stock.confidence}% confidence</small></article>)}</section>
      <section className="strength"><div><p className="eyebrow">TODAY&apos;S STRENGTH</p><h2>Broad market momentum is <span>bullish</span></h2><small>{scan?.universeSize ?? 0} instruments analysed · Updated {scan ? new Date(scan.asOf).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}) : '—'}</small></div><div className="breadth"><div><b>68%</b><span>Advancing</span></div><div><b>24%</b><span>Declining</span></div><div><b>08%</b><span>Unchanged</span></div></div></section>
      <RecommendationTable title="Top 10 Strong BUY" rows={buys} tone="buy"/><RecommendationTable title="Top 10 Strong SELL" rows={sells} tone="sell"/>
      <footer>{scan?.disclaimer ?? 'Analysis only. The user makes every trading decision.'}</footer>
    </div></main>;
}
