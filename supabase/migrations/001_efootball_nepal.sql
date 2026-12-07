-- ============================================================================
-- eFootball Nepal — Complete Single-Organization Tournament Platform Schema
-- Run this entire file once in Supabase SQL Editor.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Site Settings (Custom Logo & Social Media Links)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  org_name TEXT NOT NULL DEFAULT 'eFootball Nepal',
  logo_url TEXT,
  social_links JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.site_settings (id, org_name, logo_url, social_links)
VALUES (1, 'eFootball Nepal', NULL, '[]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 2. Tournament Forms Table
CREATE TABLE IF NOT EXISTS public.tournament_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  banner_url TEXT,
  qr_code_url TEXT,
  registration_fee NUMERIC(10, 2) DEFAULT 0,
  max_slots INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'ended')),
  core_fields JSONB NOT NULL DEFAULT '{"name": true, "ingame_name": true, "payment_status": true, "email": false, "phone": false}'::jsonb,
  custom_fields JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Tournament Participants Table (1 Registration per IP per Form)
CREATE TABLE IF NOT EXISTS public.tournament_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES public.tournament_forms(id) ON DELETE CASCADE,
  registration_code TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  ingame_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  custom_answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  payment_choice TEXT NOT NULL DEFAULT 'pay_later' CHECK (payment_choice IN ('pay_now', 'pay_later')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('paid', 'unpaid')),
  transaction_id TEXT,
  payment_screenshot_url TEXT,
  submitter_ip TEXT NOT NULL,
  added_by_admin BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT unique_submission_per_ip_per_form UNIQUE (form_id, submitter_ip)
);

CREATE INDEX IF NOT EXISTS idx_participants_form_id ON public.tournament_participants(form_id);
CREATE INDEX IF NOT EXISTS idx_forms_status ON public.tournament_forms(status);

-- 4. Atomic Registration Function (Enforces Active Form, Capacity & 1-Per-IP)
CREATE OR REPLACE FUNCTION public.register_player_with_ip(
  p_form_id UUID,
  p_full_name TEXT,
  p_ingame_name TEXT,
  p_email TEXT DEFAULT NULL,
  p_phone TEXT DEFAULT NULL,
  p_custom_answers JSONB DEFAULT '{}'::jsonb,
  p_payment_choice TEXT DEFAULT 'pay_later',
  p_transaction_id TEXT DEFAULT NULL,
  p_payment_screenshot_url TEXT DEFAULT NULL,
  p_submitter_ip TEXT DEFAULT '0.0.0.0'
) RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_form RECORD;
  v_count INTEGER;
  v_code TEXT;
  v_new_id UUID;
BEGIN
  -- Lock form row to prevent race-condition oversubscription
  SELECT * INTO v_form
  FROM public.tournament_forms
  WHERE id = p_form_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tournament form not found.';
  END IF;

  IF v_form.status <> 'active' THEN
    RAISE EXCEPTION 'Registration for this tournament has ended.';
  END IF;

  -- Check 1 submission per IP address for this tournament
  IF EXISTS (
    SELECT 1 FROM public.tournament_participants
    WHERE form_id = p_form_id AND submitter_ip = p_submitter_ip
  ) THEN
    RAISE EXCEPTION 'You have already registered for this tournament from this IP address.';
  END IF;

  -- Check maximum slot limit if configured
  SELECT COUNT(*) INTO v_count
  FROM public.tournament_participants
  WHERE form_id = p_form_id;

  IF v_form.max_slots IS NOT NULL AND v_count >= v_form.max_slots THEN
    UPDATE public.tournament_forms SET status = 'ended', updated_at = now() WHERE id = p_form_id;
    RAISE EXCEPTION 'Maximum player slots reached for this tournament.';
  END IF;

  v_code := 'EFN-' || EXTRACT(YEAR FROM now())::TEXT || '-' || LPAD((v_count + 1)::TEXT, 4, '0');

  INSERT INTO public.tournament_participants (
    form_id,
    registration_code,
    full_name,
    ingame_name,
    email,
    phone,
    custom_answers,
    payment_choice,
    payment_status,
    transaction_id,
    payment_screenshot_url,
    submitter_ip,
    added_by_admin
  ) VALUES (
    p_form_id,
    v_code,
    p_full_name,
    p_ingame_name,
    NULLIF(TRIM(COALESCE(p_email, '')), ''),
    NULLIF(TRIM(COALESCE(p_phone, '')), ''),
    COALESCE(p_custom_answers, '{}'::jsonb),
    CASE WHEN p_payment_choice = 'pay_now' THEN 'pay_now' ELSE 'pay_later' END,
    'unpaid',
    NULLIF(TRIM(COALESCE(p_transaction_id, '')), ''),
    NULLIF(TRIM(COALESCE(p_payment_screenshot_url, '')), ''),
    p_submitter_ip,
    false
  )
  RETURNING id INTO v_new_id;

  -- Automatically close registration if capacity was just filled
  IF v_form.max_slots IS NOT NULL AND (v_count + 1) >= v_form.max_slots THEN
    UPDATE public.tournament_forms SET status = 'ended', updated_at = now() WHERE id = p_form_id;
  END IF;

  RETURN jsonb_build_object(
    'id', v_new_id,
    'registration_code', v_code
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.register_player_with_ip TO anon, authenticated, service_role;

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tournament_participants ENABLE ROW LEVEL SECURITY;

-- Public Read Policies
DROP POLICY IF EXISTS "Public read site settings" ON public.site_settings;
CREATE POLICY "Public read site settings"
ON public.site_settings FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Public read active forms" ON public.tournament_forms;
CREATE POLICY "Public read active forms"
ON public.tournament_forms FOR SELECT
USING (status = 'active');

DROP POLICY IF EXISTS "Public read active form participants" ON public.tournament_participants;
CREATE POLICY "Public read active form participants"
ON public.tournament_participants FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.tournament_forms f
    WHERE f.id = tournament_participants.form_id
      AND f.status = 'active'
  )
);

-- 6. Storage Buckets for Tournament Banners, Payment QR Codes, Custom Logo & Player Proofs
INSERT INTO storage.buckets (id, name, public)
VALUES ('efootball-assets', 'efootball-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read efootball assets" ON storage.objects;
CREATE POLICY "Public read efootball assets"
ON storage.objects FOR SELECT
USING (bucket_id = 'efootball-assets');

DROP POLICY IF EXISTS "Public upload player proofs" ON storage.objects;
CREATE POLICY "Public upload player proofs"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'efootball-assets');
