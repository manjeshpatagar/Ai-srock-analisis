-- CreateTable
CREATE TABLE "UpstoxConnection" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "tokenType" TEXT,
    "scope" TEXT,
    "expiresAt" TIMESTAMP(3),
    "profile" JSONB,
    "lastAuthenticatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UpstoxConnection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instruments" (
    "id" TEXT NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "exchange" TEXT NOT NULL,
    "symbol" TEXT NOT NULL,
    "company_name" TEXT,
    "isin" TEXT,
    "tick_size" DOUBLE PRECISION,
    "lot_size" INTEGER,
    "expiry" TIMESTAMP(3),
    "strike" DOUBLE PRECISION,
    "instrument_type" TEXT,
    "segment" TEXT,
    "raw" JSONB,
    "synced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "instruments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "instrument_sync_runs" (
    "id" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "exchanges" TEXT[],
    "total_fetched" INTEGER NOT NULL DEFAULT 0,
    "total_upserted" INTEGER NOT NULL DEFAULT 0,
    "error" TEXT,
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMP(3),

    CONSTRAINT "instrument_sync_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "market_candles" (
    "id" TEXT NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "timeframe" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL,
    "open" DOUBLE PRECISION NOT NULL,
    "high" DOUBLE PRECISION NOT NULL,
    "low" DOUBLE PRECISION NOT NULL,
    "close" DOUBLE PRECISION NOT NULL,
    "volume" DOUBLE PRECISION NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "market_candles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicator_calculations" (
    "id" TEXT NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "timeframe" TEXT NOT NULL,
    "indicator" TEXT NOT NULL,
    "parameters" JSONB NOT NULL,
    "values" JSONB NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'manual',
    "calculated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "indicator_calculations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "indicator_configs" (
    "id" TEXT NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "timeframe" TEXT NOT NULL,
    "indicator" TEXT NOT NULL,
    "parameters" JSONB NOT NULL,
    "lookback" INTEGER NOT NULL DEFAULT 250,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "last_run_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "indicator_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UpstoxConnection_userId_key" ON "UpstoxConnection"("userId");

-- CreateIndex
CREATE INDEX "UpstoxConnection_revokedAt_idx" ON "UpstoxConnection"("revokedAt");

-- CreateIndex
CREATE UNIQUE INDEX "instruments_instrument_key_key" ON "instruments"("instrument_key");

-- CreateIndex
CREATE INDEX "instruments_exchange_idx" ON "instruments"("exchange");

-- CreateIndex
CREATE INDEX "instruments_symbol_idx" ON "instruments"("symbol");

-- CreateIndex
CREATE INDEX "instruments_isin_idx" ON "instruments"("isin");

-- CreateIndex
CREATE INDEX "instruments_instrument_type_idx" ON "instruments"("instrument_type");

-- CreateIndex
CREATE INDEX "instruments_expiry_idx" ON "instruments"("expiry");

-- CreateIndex
CREATE INDEX "instrument_sync_runs_status_idx" ON "instrument_sync_runs"("status");

-- CreateIndex
CREATE INDEX "instrument_sync_runs_started_at_idx" ON "instrument_sync_runs"("started_at");

-- CreateIndex
CREATE INDEX "market_candles_instrument_key_timeframe_timestamp_idx" ON "market_candles"("instrument_key", "timeframe", "timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "market_candles_instrument_key_timeframe_timestamp_key" ON "market_candles"("instrument_key", "timeframe", "timestamp");

-- CreateIndex
CREATE INDEX "indicator_calculations_instrument_key_timeframe_indicator_idx" ON "indicator_calculations"("instrument_key", "timeframe", "indicator");

-- CreateIndex
CREATE INDEX "indicator_calculations_calculated_at_idx" ON "indicator_calculations"("calculated_at");

-- CreateIndex
CREATE INDEX "indicator_configs_active_idx" ON "indicator_configs"("active");

-- CreateIndex
CREATE INDEX "indicator_configs_instrument_key_timeframe_indicator_idx" ON "indicator_configs"("instrument_key", "timeframe", "indicator");
