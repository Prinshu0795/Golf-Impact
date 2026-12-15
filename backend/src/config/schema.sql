-- ============================================================
-- Golf Impact Database Schema
-- Run this in Supabase SQL Editor
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- USERS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  charity_id UUID,
  donation_pct DECIMAL(5,2) DEFAULT 10.00 CHECK (donation_pct >= 10 AND donation_pct <= 100),
  avatar_url TEXT,
  phone VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CHARITIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS charities (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  short_description VARCHAR(500),
  image_url TEXT,
  banner_url TEXT,
  website VARCHAR(255),
  category VARCHAR(100),
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  total_raised DECIMAL(12,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.charities ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.charities FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.charities TO service_role;

-- Add foreign key for users.charity_id after charities table is created
ALTER TABLE users ADD CONSTRAINT fk_users_charity 
  FOREIGN KEY (charity_id) REFERENCES charities(id) ON DELETE SET NULL;

-- ============================================================
-- SCORES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS scores (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 45),
  score_date DATE NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, score_date)
);

-- Index for fast score lookups
CREATE INDEX IF NOT EXISTS idx_scores_user_id ON scores(user_id);
CREATE INDEX IF NOT EXISTS idx_scores_date ON scores(score_date DESC);

-- ============================================================
-- SUBSCRIPTIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan VARCHAR(20) NOT NULL CHECK (plan IN ('monthly', 'yearly')),
  status VARCHAR(20) DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'expired', 'cancelled', 'past_due')),
  -- Razorpay payment identifiers
  razorpay_order_id   VARCHAR(255),
  razorpay_payment_id VARCHAR(255),
  razorpay_signature  VARCHAR(512),
  amount DECIMAL(10,2),
  currency VARCHAR(10) DEFAULT 'INR',
  starts_at            TIMESTAMPTZ,
  expires_at           TIMESTAMPTZ,
  current_period_start TIMESTAMPTZ,
  current_period_end   TIMESTAMPTZ,
  cancel_at_period_end BOOLEAN DEFAULT false,
  cancelled_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_razorpay_order ON subscriptions(razorpay_order_id);

-- ============================================================
-- DRAWS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS draws (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draw_type VARCHAR(10) NOT NULL CHECK (draw_type IN ('3match', '4match', '5match')),
  mode VARCHAR(20) DEFAULT 'random' CHECK (mode IN ('random', 'algorithmic')),
  winning_numbers INTEGER[] NOT NULL,
  prize_pool DECIMAL(12,2) DEFAULT 0.00,
  jackpot_amount DECIMAL(12,2) DEFAULT 0.00,
  jackpot_rolled_over BOOLEAN DEFAULT false,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'simulated', 'published')),
  draw_date DATE NOT NULL,
  created_by UUID REFERENCES users(id),
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- DRAW ENTRIES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS draw_entries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draw_id UUID NOT NULL REFERENCES draws(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  numbers_played INTEGER[] NOT NULL,
  matches INTEGER DEFAULT 0,
  is_winner BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(draw_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_draw_entries_draw_id ON draw_entries(draw_id);
CREATE INDEX IF NOT EXISTS idx_draw_entries_user_id ON draw_entries(user_id);

-- ============================================================
-- PAYMENTS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL CHECK (type IN ('subscription', 'prize_payout', 'charity_donation', 'independent_donation')),
  provider VARCHAR(50) DEFAULT 'razorpay',
  provider_order_id   VARCHAR(255),
  provider_payment_id VARCHAR(255),
  amount DECIMAL(12,2) NOT NULL,
  currency VARCHAR(10) DEFAULT 'INR',
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
  description TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider_order ON payments(provider_order_id);

-- ============================================================
-- PAYMENT EVENTS TABLE (Razorpay webhook log)
-- ============================================================
CREATE TABLE IF NOT EXISTS payment_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_type VARCHAR(100) NOT NULL,
  payload JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_events_type ON payment_events(event_type);

-- ============================================================
-- WINNER VERIFICATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS winner_verifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  draw_id UUID NOT NULL REFERENCES draws(id) ON DELETE CASCADE,
  draw_entry_id UUID REFERENCES draw_entries(id),
  prize_amount DECIMAL(12,2) NOT NULL,
  proof_url TEXT,
  proof_filename VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'paid')),
  admin_notes TEXT,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_winner_verifications_user_id ON winner_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_winner_verifications_status ON winner_verifications(status);

-- ============================================================
-- CHARITY DONATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS charity_donations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  draw_id UUID REFERENCES draws(id),
  charity_id UUID NOT NULL REFERENCES charities(id),
  user_id UUID REFERENCES users(id),
  amount DECIMAL(12,2) NOT NULL,
  type VARCHAR(30) DEFAULT 'draw_allocation' CHECK (type IN ('draw_allocation', 'prize_percentage', 'independent')),
  stripe_payment_id VARCHAR(255),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CHARITY EVENTS TABLE (for charity profiles)
-- ============================================================
CREATE TABLE IF NOT EXISTS charity_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  charity_id UUID NOT NULL REFERENCES charities(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_date DATE,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- UPDATED_AT TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_charities_updated_at BEFORE UPDATE ON charities FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_scores_updated_at BEFORE UPDATE ON scores FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_subscriptions_updated_at BEFORE UPDATE ON subscriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_draws_updated_at BEFORE UPDATE ON draws FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_winner_verifications_updated_at BEFORE UPDATE ON winner_verifications FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- SEED DATA - Charities
-- ============================================================
INSERT INTO public.charities (id, name, category, short_description, description, website, is_featured) VALUES
('cd61bcda-76ea-4ee9-8ab9-9c69b470f000', 'The Akshaya Patra Foundation', 'Food Security', 'Provides cooked meals for children in Indian schools.', 'The Akshaya Patra Foundation runs school kitchens and delivers midday meals through the PM POSHAN programme. Its work helps children attend school and learn without going hungry.', 'https://www.akshayapatra.org/', true),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f001', 'CRY – Child Rights and You', 'Child Rights', 'Helps children stay in school and grow up safe and healthy.', 'CRY works with local organisations across India on child nutrition, education and protection. Its projects address barriers such as child labour and early marriage.', 'https://www.cry.org/', true),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f002', 'Wildlife Trust of India', 'Environment', 'Protects wildlife and helps communities live alongside wild animals.', 'Wildlife Trust of India works with forest departments and local communities to protect threatened species. Its projects include elephant conservation in Meghalaya and marine wildlife protection along the Indian coast.', 'https://www.wti.org.in/', true),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f003', 'Goonj', 'Community Development', 'Connects surplus clothing and supplies with village-led projects.', 'Goonj collects and sorts reusable materials from cities across India. Rural communities identify local priorities, such as repairing roads or restoring ponds, and receive essential supplies in recognition of their work.', 'https://goonj.org/', false),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f004', 'HelpAge India', 'Elder Care', 'Brings healthcare and practical support to older people.', 'HelpAge India provides older adults with access to primary healthcare, including mobile services. It also supports livelihoods and helps older people understand and exercise their rights.', 'https://www.helpageindia.org/', false),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f005', 'Pratham Education Foundation', 'Education', 'Helps children build reading and maths skills.', 'Pratham works with families, schools and governments in India. Its Teaching at the Right Level approach groups children by their current skills so they can practise reading and arithmetic at a suitable pace.', 'https://www.pratham.org/', false),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f006', 'Smile Foundation', 'Education', 'Supports school education for children from underserved communities.', 'Smile Foundation works with schools and communities across India to help children access education. Its programmes include learning support and scholarships for students continuing their studies.', 'https://www.smilefoundationindia.org/', false),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f007', 'Educate Girls', 'Education', 'Helps girls who are out of school return to the classroom.', 'Educate Girls works with volunteers, families and government schools in rural India to identify girls who are missing out on education. It supports enrolment and helps children strengthen basic learning skills.', 'https://www.educategirls.ngo/', false),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f008', 'Magic Bus India Foundation', 'Youth Development', 'Builds life skills for adolescents and job skills for young adults.', 'Magic Bus works with young people in India as they move from school into work. Activity-based lessons build teamwork and confidence, while livelihood programmes prepare young adults for employment.', 'https://www.magicbus.org/', false),
('cd61bcda-76ea-4ee9-8ab9-9c69b470f009', 'WaterAid India', 'Water & Sanitation', 'Works with communities to improve drinking water and sanitation.', 'WaterAid India supports access to safe water, toilets and handwashing facilities. Its work includes helping communities and schools develop lasting hygiene practices.', 'https://www.wateraid.org/in/', false)
ON CONFLICT (id) DO NOTHING;

-- ============================================================
-- MIGRATION: Stripe ? Razorpay (Run for EXISTING databases)
-- ============================================================
-- Safe to run multiple times (IF NOT EXISTS guards)

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS razorpay_order_id   VARCHAR(255),
  ADD COLUMN IF NOT EXISTS razorpay_payment_id VARCHAR(255),
  ADD COLUMN IF NOT EXISTS razorpay_signature  VARCHAR(512),
  ADD COLUMN IF NOT EXISTS currency            VARCHAR(10) DEFAULT 'INR',
  ADD COLUMN IF NOT EXISTS starts_at           TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS expires_at          TIMESTAMPTZ;

ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS provider            VARCHAR(50)  DEFAULT 'razorpay',
  ADD COLUMN IF NOT EXISTS provider_order_id   VARCHAR(255),
  ADD COLUMN IF NOT EXISTS provider_payment_id VARCHAR(255);

CREATE INDEX IF NOT EXISTS idx_subscriptions_razorpay_order ON subscriptions(razorpay_order_id);
CREATE INDEX IF NOT EXISTS idx_payments_provider_order      ON payments(provider_order_id);

CREATE TABLE IF NOT EXISTS payment_events (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_type VARCHAR(100) NOT NULL,
  payload    JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_events_type ON payment_events(event_type);


-- Support inbox.
ALTER TABLE payments ADD COLUMN IF NOT EXISTS metadata JSONB;
-- Only the backend service role reads or modifies these messages.
CREATE TABLE IF NOT EXISTS support_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);
ALTER TABLE support_messages ENABLE ROW LEVEL SECURITY;

-- Record a confirmed external payout and reserve the charity share atomically.
CREATE OR REPLACE FUNCTION public.record_prize_payout(verification_id UUID)
RETURNS JSONB LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
DECLARE
  prize winner_verifications%ROWTYPE;
  golfer users%ROWTYPE;
  share NUMERIC(12,2);
BEGIN
  SELECT * INTO prize FROM winner_verifications
    WHERE id = verification_id AND status = 'approved' FOR UPDATE;
  IF NOT FOUND THEN RETURN NULL; END IF;
  SELECT * INTO golfer FROM users WHERE id = prize.user_id FOR SHARE;
  PERFORM 1 FROM charities WHERE id = golfer.charity_id AND is_active FOR SHARE;
  IF NOT FOUND THEN RETURN jsonb_build_object('missing_charity', true); END IF;
  share := round(prize.prize_amount * coalesce(golfer.donation_pct, 10) / 100, 2);
  INSERT INTO charity_donations (draw_id, charity_id, user_id, amount, type, status)
    VALUES (prize.draw_id, golfer.charity_id, golfer.id, share, 'prize_percentage', 'pending');
  UPDATE winner_verifications SET status = 'paid', paid_at = now()
    WHERE id = prize.id RETURNING * INTO prize;
  RETURN jsonb_build_object('verification', to_jsonb(prize), 'donation', share);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.record_prize_payout(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_prize_payout(UUID) TO service_role;

-- Verified signup and backend-only account access
alter table public.users enable row level security;
revoke all on table public.users from public, anon, authenticated;
grant select, insert, update, delete on public.users to service_role;
alter table public.users add column if not exists email_verified_at timestamptz;

create table if not exists public.signup_challenges (
  address_key text primary key,
  code_hash text not null,
  sent_at timestamptz not null default now(),
  attempts integer not null default 0
);
alter table public.signup_challenges enable row level security;
revoke all on table public.signup_challenges from public, anon, authenticated;
grant select, insert, update, delete on public.signup_challenges to service_role;

create or replace function public.signup_challenge(address_digest text, code_digest text, operation text)
returns boolean language plpgsql security invoker set search_path = '' as $$
declare
  saved public.signup_challenges%rowtype;
begin
  if operation = 'issue' then
    delete from public.signup_challenges where sent_at < now() - interval '10 minutes';
    insert into public.signup_challenges as c (address_key,code_hash)
      values (address_digest,code_digest)
      on conflict (address_key) do update set code_hash=excluded.code_hash, sent_at=now(), attempts=0
      where c.sent_at <= now() - interval '60 seconds';
    return found;
  elsif operation = 'cancel' then
    delete from public.signup_challenges where address_key=address_digest and code_hash=code_digest;
    return found;
  elsif operation = 'verify' then
    update public.signup_challenges set attempts=attempts+1
      where address_key=address_digest and sent_at > now() - interval '10 minutes' and attempts < 5
      returning * into saved;
    if found and saved.code_hash=code_digest then
      delete from public.signup_challenges where address_key=address_digest;
      return true;
    end if;
  end if;
  return false;
end;
$$;
revoke execute on function public.signup_challenge(text,text,text) from public, anon, authenticated;
grant execute on function public.signup_challenge(text,text,text) to service_role;
