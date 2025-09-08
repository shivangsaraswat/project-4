-- Enable pgcrypto for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Fabric Templates Table
CREATE TABLE IF NOT EXISTS fabric_templates (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  template_code TEXT NOT NULL UNIQUE,
  fabric_json JSONB NOT NULL,
  canvas_size JSONB NOT NULL DEFAULT '{"width": 800, "height": 600}'::jsonb,
  background_image_url TEXT,
  preview_image_url TEXT,
  created_by TEXT DEFAULT 'Admin',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Fabric Certificates Table (human-readable TEXT id)
CREATE TABLE IF NOT EXISTS fabric_certificates (
  id TEXT PRIMARY KEY,
  template_id UUID REFERENCES fabric_templates(id) ON DELETE SET NULL,
  recipient_name TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  recipient_position TEXT NOT NULL,
  tenure TEXT DEFAULT '',
  issue_date DATE DEFAULT CURRENT_DATE,
  issued_by TEXT DEFAULT 'Namdapha House Council',
  status TEXT DEFAULT 'valid',
  certificate_image_url TEXT,
  certificate_pdf_url TEXT,
  certificate_data JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Notes:
-- 1) `id` is TEXT for human-readable certificate codes (e.g. 'CERT-20250903-001'). Generate these on the server when inserting.
--    Example generation strategies:
--      - Use a monotonic counter stored in a DB table and format with prefix+date.
--      - Use UUID truncated or base62 encoded if you need some randomness but still readable.
--      - Use a combination of timestamp + random suffix.
-- 2) Run this script in Supabase SQL Editor or via psql against your Postgres database.
-- 3) Add indexes as needed, e.g. on template_code or recipient_email for faster lookups.
