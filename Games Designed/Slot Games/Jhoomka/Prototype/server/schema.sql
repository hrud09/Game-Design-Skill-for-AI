CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY,
  token_hash text NOT NULL UNIQUE,
  balance bigint NOT NULL CHECK (balance >= 0),
  rescued_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rounds (
  id uuid PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players(id),
  request_id uuid NOT NULL,
  config_version text NOT NULL,
  bet bigint NOT NULL CHECK (bet > 0),
  status text NOT NULL CHECK (status IN ('complete', 'awaiting_choice')),
  base jsonb NOT NULL,
  bonus jsonb,
  base_win bigint NOT NULL,
  bonus_win bigint NOT NULL DEFAULT 0,
  forced text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (player_id, request_id)
);
-- A player can have only one bonus waiting for a choice.
CREATE UNIQUE INDEX IF NOT EXISTS one_open_bonus ON rounds (player_id) WHERE status = 'awaiting_choice';
CREATE INDEX IF NOT EXISTS rounds_by_player ON rounds (player_id, created_at);
-- Every coin movement. The sum for a player always equals their balance.
CREATE TABLE IF NOT EXISTS ledger (
  id bigserial PRIMARY KEY,
  player_id uuid NOT NULL REFERENCES players(id),
  round_id uuid REFERENCES rounds(id),
  kind text NOT NULL CHECK (kind IN ('welcome', 'bet', 'win', 'bonus_win', 'rescue', 'test_coins')),
  amount bigint NOT NULL,
  balance_after bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ledger_by_player ON ledger (player_id, id);
