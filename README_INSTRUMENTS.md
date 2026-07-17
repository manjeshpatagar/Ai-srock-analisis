# Upstox Instrument Sync

This implementation adds `InstrumentModule` under `src/modules/instruments`.

## What It Syncs

The daily scheduler downloads the Upstox BOD JSON gzip files for:

- NSE: `https://assets.upstox.com/market-quote/instruments/exchange/NSE.json.gz`
- BSE: `https://assets.upstox.com/market-quote/instruments/exchange/BSE.json.gz`

The sync stores normalized instruments in PostgreSQL with:

- `instrument_key`
- `exchange`
- `symbol`
- `company_name`
- `isin`
- `tick_size`
- `lot_size`
- `expiry`
- `strike`
- `instrument_type`

The raw Upstox payload is also stored in `raw` for future field compatibility.

## Database

Generate Prisma Client and run a migration:

```bash
npx prisma generate
npx prisma migrate dev --name add_instruments
```

## Scheduler

`InstrumentSyncService` runs daily at 2 AM server time using `@nestjs/schedule`.

## APIs

```text
GET /api/instruments
GET /api/instruments/search?q=reliance
GET /api/instruments/:id
```

Supported query parameters:

- `page`
- `limit`
- `exchange=NSE|BSE`
- `instrumentType`
- `symbol`
- `isin`
- `expiryFrom`
- `expiryTo`
- `q` for `/search`

Swagger is available at:

```text
GET /api/docs
```

## Tests

```bash
npm test
npm run test:e2e
npm run build
```
