-- Run this in Neon to set up the schema

CREATE TABLE IF NOT EXISTS client_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  business TEXT,
  email TEXT UNIQUE NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  has_roadmap BOOLEAN DEFAULT false,
  ceni_record_id TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_slug TEXT UNIQUE NOT NULL REFERENCES client_profiles(slug),
  data JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roadmap_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_slug TEXT NOT NULL REFERENCES client_profiles(slug),
  project INTEGER,
  owner TEXT,
  type TEXT,
  title TEXT,
  detail TEXT,
  week DATE,
  due DATE,
  milestone TEXT,
  source TEXT DEFAULT 'confirmed',
  released BOOLEAN DEFAULT false,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS checkins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_slug TEXT NOT NULL REFERENCES client_profiles(slug),
  data JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_tasks_client ON roadmap_tasks(client_slug);
CREATE INDEX IF NOT EXISTS idx_checkins_client ON checkins(client_slug);

-- Client auth (added Dec 2026)
ALTER TABLE client_profiles ADD COLUMN IF NOT EXISTS first TEXT;

CREATE TABLE IF NOT EXISTS client_magic_links (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token      TEXT UNIQUE NOT NULL,
  client_slug TEXT NOT NULL REFERENCES client_profiles(slug),
  email      TEXT NOT NULL,
  used       BOOLEAN DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS client_sessions (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token      TEXT UNIQUE NOT NULL,
  client_slug TEXT NOT NULL REFERENCES client_profiles(slug),
  email      TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);
