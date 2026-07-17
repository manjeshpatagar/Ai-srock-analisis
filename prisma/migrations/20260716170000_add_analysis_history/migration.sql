-- Analysis history only. These records support auditability; they cannot create orders.
CREATE TABLE "recommendations" (
    "id" TEXT NOT NULL,
    "instrument_key" TEXT NOT NULL,
    "signal" TEXT NOT NULL,
    "ai_score" INTEGER NOT NULL,
    "confidence" INTEGER NOT NULL,
    "risk" INTEGER NOT NULL,
    "entry_price" DOUBLE PRECISION NOT NULL,
    "stop_loss" DOUBLE PRECISION NOT NULL,
    "targets" JSONB NOT NULL,
    "explanation" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "recommendations_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "recommendations_instrument_key_created_at_idx" ON "recommendations"("instrument_key", "created_at");
CREATE INDEX "recommendations_signal_ai_score_idx" ON "recommendations"("signal", "ai_score");

CREATE TABLE "scanner_runs" (
    "id" TEXT NOT NULL,
    "universe" TEXT NOT NULL,
    "scanned_count" INTEGER NOT NULL,
    "buy_count" INTEGER NOT NULL,
    "sell_count" INTEGER NOT NULL,
    "result" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "scanner_runs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "scanner_runs_created_at_idx" ON "scanner_runs"("created_at");
