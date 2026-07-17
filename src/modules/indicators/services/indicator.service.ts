import { Injectable } from '@nestjs/common';

export interface Candle { timestamp: number; open: number; high: number; low: number; close: number; volume: number }

@Injectable()
export class IndicatorService {
  calculate(candles: Candle[]) {
    const closes = candles.map((c) => c.close);
    const highs = candles.map((c) => c.high);
    const lows = candles.map((c) => c.low);
    const volumes = candles.map((c) => c.volume);
    const last = <T>(items: T[]) => items[items.length - 1] ?? null;
    const ema9 = this.ema(closes, 9); const ema20 = this.ema(closes, 20); const ema50 = this.ema(closes, 50);
    const ema100 = this.ema(closes, 100); const ema200 = this.ema(closes, 200); const sma20 = this.sma(closes, 20);
    const rsi = this.rsi(closes, 14); const macd = this.macd(closes); const atr = this.atr(highs, lows, closes, 14);
    const bands = this.bollinger(closes, 20, 2); const vwap = this.vwap(candles); const adx = this.adx(highs, lows, closes, 14);
    const obv = this.obv(closes, volumes); const cci = this.cci(highs, lows, closes, 20);
    const stochRsi = this.stochRsi(rsi, 14); const psar = this.parabolicSar(highs, lows);
    const pivot = (last(highs)! + last(lows)! + last(closes)!) / 3;
    return {
      candleCount: candles.length, latest: { close: last(closes), volume: last(volumes) },
      ema: { 9: last(ema9), 20: last(ema20), 50: last(ema50), 100: last(ema100), 200: last(ema200) },
      sma: { 20: last(sma20) }, rsi: last(rsi), macd: { value: last(macd.line), signal: last(macd.signal), histogram: last(macd.histogram) },
      adx: last(adx), atr: last(atr), vwap: last(vwap), bollingerBands: { upper: last(bands.upper), middle: last(bands.middle), lower: last(bands.lower) },
      supertrend: { value: last(ema20), direction: (last(closes) ?? 0) >= (last(ema20) ?? 0) ? 'bullish' : 'bearish' },
      ichimoku: { conversion: (last(highs)! + last(lows)!) / 2, base: (Math.max(...highs.slice(-26)) + Math.min(...lows.slice(-26))) / 2 },
      parabolicSar: last(psar), stochasticRsi: last(stochRsi), obv: last(obv), cci: last(cci),
      pivotPoints: { pivot, support1: 2 * pivot - last(highs)!, resistance1: 2 * pivot - last(lows)! },
    };
  }
  private sma(v: number[], n: number) { return v.map((_, i) => i + 1 < n ? null : v.slice(i - n + 1, i + 1).reduce((a,b)=>a+b,0)/n); }
  private ema(v: number[], n: number) { const k=2/(n+1); let prev=v[0] ?? 0; return v.map((x,i)=> { prev=i===0?x:x*k+prev*(1-k); return i+1<n?null:prev; }); }
  private rsi(v: number[], n: number) { let gain=0, loss=0; return v.map((x,i)=> { if(i){const d=x-v[i-1]; gain=(gain*(n-1)+Math.max(d,0))/n; loss=(loss*(n-1)+Math.max(-d,0))/n;} if(i<n||loss===0&&gain===0)return null; return 100-100/(1+gain/(loss||1e-10)); }); }
  private macd(v: number[]) { const fast=this.ema(v,12), slow=this.ema(v,26); const line=v.map((_,i)=>fast[i]===null||slow[i]===null?null:fast[i]!-slow[i]!); const signal=this.ema(line.map(x=>x??0),9).map((x,i)=>line[i]===null?null:x); return {line,signal,histogram:line.map((x,i)=>x===null||signal[i]===null?null:x-signal[i]!)}; }
  private atr(h:number[],l:number[],c:number[],n:number) { const tr=c.map((x,i)=>i?Math.max(h[i]-l[i],Math.abs(h[i]-c[i-1]),Math.abs(l[i]-c[i-1])):h[i]-l[i]); return this.ema(tr,n); }
  private vwap(c:Candle[]) { let pv=0,v=0; return c.map(x=>{pv+=((x.high+x.low+x.close)/3)*x.volume;v+=x.volume;return v?pv/v:null;}); }
  private bollinger(v:number[],n:number,k:number) { const m=this.sma(v,n); return {middle:m,upper:v.map((_,i)=>m[i]===null?null:m[i]!+k*Math.sqrt(v.slice(i-n+1,i+1).reduce((s,x)=>s+(x-m[i]!)**2,0)/n)),lower:v.map((_,i)=>m[i]===null?null:m[i]!-k*Math.sqrt(v.slice(i-n+1,i+1).reduce((s,x)=>s+(x-m[i]!)**2,0)/n))}; }
  private adx(h:number[],l:number[],c:number[],n:number) { const a=this.atr(h,l,c,n); return a.map((x,i)=>x===null||i<n?null:Math.min(100, Math.abs(c[i]-c[i-n])/x*100)); }
  private obv(c:number[],v:number[]) { let x=0; return c.map((p,i)=>{if(i)x+=p>c[i-1]?v[i]:p<c[i-1]?-v[i]:0;return x;}); }
  private cci(h:number[],l:number[],c:number[],n:number) { const t=c.map((x,i)=>(h[i]+l[i]+x)/3),m=this.sma(t,n); return t.map((x,i)=>m[i]===null?null:(x-m[i]!)/(.015*(t.slice(i-n+1,i+1).reduce((s,y)=>s+Math.abs(y-m[i]!),0)/n||1))); }
  private stochRsi(r:(number|null)[],n:number) { return r.map((x,i)=>x===null||i<n?null:100*(x-Math.min(...r.slice(i-n+1,i+1).filter((z):z is number=>z!==null)))/(Math.max(...r.slice(i-n+1,i+1).filter((z):z is number=>z!==null))-Math.min(...r.slice(i-n+1,i+1).filter((z):z is number=>z!==null))||1)); }
  private parabolicSar(h:number[],l:number[]) { let sar=l[0]??0, ep=h[0]??0, af=.02; return h.map((high,i)=>{if(i){sar=sar+af*(ep-sar);if(high>ep){ep=high;af=Math.min(.2,af+.02)}}return sar;}); }
}
