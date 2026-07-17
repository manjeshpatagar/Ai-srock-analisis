# AI Stock Analysis APIs

This service provides analysis and ranked recommendations only. It deliberately has no order, broker-order, auto-trading, or execution endpoint. Every response is informational and the user remains responsible for any trading decision.

## Live-data flow

1. Connect an Upstox account and subscribe instruments through `/api/market-data/subscribe`.
2. Upstox ticks are cached in memory (up to 500 ticks per instrument).
3. Query `/api/indicators/{instrumentKey}` or `/api/analysis/{instrumentKey}`.
4. Call `POST /api/scanner/run` to rank the currently cached instruments.

The scanner ranks live cached instruments by explainable trend, momentum, VWAP, volume, volatility, and reward/risk signals. It returns at most ten BUY, SELL, and WATCH candidates and an explicit non-advisory disclaimer.

## Analysis routes

- `GET /api/indicators/:instrumentKey`
- `GET /api/analysis/:instrumentKey`
- `GET /api/analysis/live/:instrumentKey`
- `GET /api/trend/:instrumentKey`
- `GET /api/support-resistance/:instrumentKey`
- `POST /api/scanner/run`
- `GET /api/scanner/top-buy`
- `GET /api/scanner/top-sell`
- `GET /api/scanner/watchlist`
- `GET /api/recommendations`

The Prisma migration `20260716170000_add_analysis_history` creates history tables for recommendation and scanner audit records. Apply it with `npm run prisma:migrate` after setting `DATABASE_URL`.
