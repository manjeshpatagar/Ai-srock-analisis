import { Injectable, NotFoundException } from '@nestjs/common';
import { IndicatorService } from '../../indicators/services/indicator.service';
import { MarketDataService } from '../../market-data/services/market-data.service';
import { PrismaService } from '../../../common/prisma/prisma.service';

@Injectable()
export class AnalysisService {
  constructor(private readonly marketData: MarketDataService, private readonly indicators: IndicatorService, private readonly prisma: PrismaService) {}
  analyze(symbol: string) {
    const ticks = this.marketData.getRecentTicks(symbol);
    if (!ticks.length) throw new NotFoundException('No live market data is cached for this instrument.');
    const candles = ticks.map(t => { const b=t.ohlc[0]; const p=t.ltp ?? t.closePrice ?? 0; return {timestamp:t.timestamp ?? Date.now(),open:b?.open ?? p,high:b?.high ?? p,low:b?.low ?? p,close:b?.close ?? p,volume:b?.volume ?? t.volume ?? 0}; });
    const i: any = this.indicators.calculate(candles);
    const price = i.latest.close as number; const ema20=i.ema[20] ?? price, ema50=i.ema[50] ?? price;
    const rsi=i.rsi ?? 50, macd=i.macd.histogram ?? 0, atr=i.atr ?? Math.max(price*.01, .01);
    const volumeAvg=candles.slice(-20).reduce((s,c)=>s+c.volume,0)/Math.min(20,candles.length) || 1;
    const volumeRatio=(i.latest.volume ?? 0)/volumeAvg;
    let bull=0; const strengths:string[]=[]; const weaknesses:string[]=[];
    if(price>ema20){bull+=18;strengths.push('Price is above EMA 20');} else {bull-=18;weaknesses.push('Price is below EMA 20');}
    if(ema20>ema50){bull+=16;strengths.push('EMA 20 is above EMA 50');} else {bull-=16;weaknesses.push('EMA 20 is below EMA 50');}
    if(rsi>=52&&rsi<=70){bull+=14;strengths.push(`RSI ${rsi.toFixed(1)} supports momentum`);} else if(rsi<45){bull-=14;weaknesses.push(`RSI ${rsi.toFixed(1)} is weak`);}
    if(macd>0){bull+=12;strengths.push('MACD histogram is positive');} else {bull-=12;weaknesses.push('MACD histogram is negative');}
    if(price>(i.vwap ?? price)){bull+=10;strengths.push('Price is above VWAP');} else {bull-=10;weaknesses.push('Price is below VWAP');}
    if(volumeRatio>=1.5){bull+=8;strengths.push(`Volume is ${volumeRatio.toFixed(1)}× its recent average`);}
    const direction=bull>=18?'BUY':bull<=-18?'SELL':bull>=0?'WATCH':'AVOID';
    const score=Math.round(Math.max(0,Math.min(100,50+bull))); const confidence=Math.round(Math.min(95,Math.max(35,55+Math.abs(bull)+Math.min(10,volumeRatio*3))));
    const trend=bull>=18?'Strong Bullish':bull<=-18?'Strong Bearish':'Sideways'; const risk=Math.min(100,Math.round((atr/price)*1000+(rsi>75||rsi<25?20:0)));
    const stopLoss=direction==='SELL'?price+atr*1.5:price-atr*1.5; const target1=direction==='SELL'?price-atr*1.5:price+atr*1.5;
    const result = { symbol, asOf:new Date(candles.at(-1)!.timestamp).toISOString(), signal:direction, aiScore:score, confidence, risk, trend, currentPrice:price, volumeRatio:Number(volumeRatio.toFixed(2)), entryPrice:price, stopLoss:Number(stopLoss.toFixed(2)), targets:[target1,target1+(direction==='SELL'?-atr:atr)*1.5,target1+(direction==='SELL'?-atr:atr)*3].map(x=>Number(x.toFixed(2))), expectedRewardPercent:Number((Math.abs(target1-price)/price*100).toFixed(2)), support:i.pivotPoints.support1, resistance:i.pivotPoints.resistance1, indicators:i, explanation:{summary:`${direction} signal based on trend, momentum, VWAP, and volume; this is analysis only, not investment advice.`,strengths,weaknesses} };
    // Audit persistence is deliberately best-effort: analysis must still work if PostgreSQL is temporarily unavailable.
    void this.prisma.recommendation.create({ data: { instrumentKey:symbol, signal:direction, aiScore:score, confidence, risk, entryPrice:price, stopLoss:Number(stopLoss.toFixed(2)), targets:result.targets, explanation:result.explanation } }).catch(() => undefined);
    return result;
  }
}
