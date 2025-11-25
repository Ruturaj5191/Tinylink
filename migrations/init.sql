-- init.sql - create links table
CREATE TABLE IF NOT EXISTS links (
  id bigserial PRIMARY KEY,
  code varchar(8) NOT NULL UNIQUE,
  url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  clicks bigint NOT NULL DEFAULT 0,
  last_clicked timestamptz
);
