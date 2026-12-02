CREATE TABLE IF NOT EXISTS api_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  visibility text NOT NULL DEFAULT 'internal' CHECK (visibility IN ('internal', 'public')),
  source_url text,
  auth_type text NOT NULL DEFAULT 'none' CHECK (auth_type IN ('none', 'bearer', 'header')),
  auth_header text,
  auth_secret text,
  interval_minutes integer NOT NULL DEFAULT 0 CHECK (interval_minutes IN (0, 15, 60, 1440)),
  next_sync_at timestamptz,
  last_checked_at timestamptz,
  last_synced_at timestamptz,
  sync_error text,
  revision integer NOT NULL DEFAULT 1,
  created_by uuid NOT NULL REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS api_endpoints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES api_services(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS','TRACE')),
  path text NOT NULL,
  title text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  definition jsonb NOT NULL,
  source text NOT NULL CHECK (source IN ('manual','openapi')),
  notes text NOT NULL DEFAULT '',
  missing boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (service_id, method, path)
);
CREATE TABLE IF NOT EXISTS api_sync_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id uuid NOT NULL REFERENCES api_services(id) ON DELETE CASCADE,
  base_revision integer NOT NULL,
  spec jsonb NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','applied','superseded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  applied_at timestamptz
);
ALTER TABLE api_endpoints ADD COLUMN IF NOT EXISTS payload_examples jsonb NOT NULL DEFAULT '{}';
ALTER TABLE api_services ADD COLUMN IF NOT EXISTS team_code text CHECK (team_code IN ('BAS','BPS','AHS','AMS','IS','ES'));
ALTER TABLE api_services DROP COLUMN IF EXISTS space_id;
CREATE INDEX IF NOT EXISTS api_services_schedule ON api_services(next_sync_at) WHERE interval_minutes > 0;
CREATE INDEX IF NOT EXISTS api_sync_runs_service ON api_sync_runs(service_id, created_at DESC);
