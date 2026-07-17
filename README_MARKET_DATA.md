# Upstox Market Data WebSocket

This implementation adds `MarketDataModule` under `src/modules/market-data`.

## Upstream Upstox Flow

1. Reads the encrypted Upstox access token from the existing `UpstoxTokenRepository`.
2. Calls `GET /v3/feed/market-data-feed/authorize`.
3. Connects to the returned one-time `authorized_redirect_uri`.
4. Sends binary subscription messages to Upstox.
5. Decodes Protobuf feed messages using `src/modules/market-data/proto/MarketDataFeed.proto`.
6. Broadcasts normalized JSON ticks over Socket.IO.

## Socket.IO

Namespace:

```text
/market-data
```

Client events:

```text
market:subscribe
market:unsubscribe
market:status
```

Server events:

```text
market:data
market:status
market:error
market:heartbeat
market:raw
```

Example subscribe payload:

```json
{
  "userId": "default",
  "mode": "full",
  "instrumentKeys": ["NSE_EQ|INE002A01018"]
}
```

`market:data` contains normalized fields:

- `instrumentKey`
- `timestamp`
- `ltp`
- `closePrice`
- `lastTradedQuantity`
- `volume`
- `ohlc`
- `raw`

## REST Controls

```text
POST /api/market-data/subscribe
POST /api/market-data/unsubscribe
POST /api/market-data/connect
POST /api/market-data/disconnect
GET /api/market-data/status
```

## Reliability

- Automatic reconnect with exponential backoff.
- Resubscribes active instruments after reconnect.
- Heartbeat pings every 15 seconds.
- Stale upstream connections are terminated and reconnected.
- Upstream decode and connection errors are logged and emitted through `market:error`.

## Notes

Upstox V3 market feed messages are Protobuf encoded. The local proto file is copied into `dist` during `nest build` through `nest-cli.json` assets.
