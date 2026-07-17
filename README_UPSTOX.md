# Upstox OAuth Backend Integration

This implementation adds a complete NestJS `UpstoxModule` under `src/modules/upstox`.

## Environment

Copy `.env.example` to `.env` and set:

```bash
UPSTOX_API_KEY=
UPSTOX_API_SECRET=
UPSTOX_REDIRECT_URI=
UPSTOX_BASE_URL=https://api.upstox.com
TOKEN_ENCRYPTION_KEY=
DATABASE_URL=
```

`TOKEN_ENCRYPTION_KEY` is used to encrypt OAuth tokens before storing them in PostgreSQL. If it is not set, the module derives encryption from `UPSTOX_API_SECRET`.

## Database

```bash
npm install
npx prisma generate
npx prisma migrate dev --name add_upstox_connection
```

The Prisma model is `UpstoxConnection`. It stores encrypted access and refresh tokens, expiry metadata, cached profile data, and local revocation state.

## OAuth Flow

1. `GET /api/upstox/login?state=<userId>` redirects to Upstox.
2. Upstox redirects back to `UPSTOX_REDIRECT_URI` with `?code=...&state=...`.
3. `GET /api/upstox/callback` exchanges the code for a token and stores it securely.
4. `GET /api/upstox/profile?userId=<userId>` calls `/v2/user/profile`.
5. `POST /api/upstox/logout?userId=<userId>` revokes the local connection.

You can also pass `x-upstox-user-id` instead of `?userId=` for profile, refresh, and logout.

## Swagger

Run the API and open:

```text
http://localhost:3000/api/docs
```

## Tests

```bash
npm test
npm run test:e2e
```

## Upstox Endpoints Used

Based on the current Upstox developer docs:

- Authorization dialog: `https://api.upstox.com/v2/login/authorization/dialog`
- Token exchange: `https://api.upstox.com/v2/login/authorization/token`
- Profile: `https://api.upstox.com/v2/user/profile`
