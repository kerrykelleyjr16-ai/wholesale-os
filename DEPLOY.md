# Deploying Wholesale OS to Vercel

## Prerequisites
- Supabase project with schema applied and seed data loaded
- Vercel account
- Anthropic API key

---

## 1. Apply Database Schema

Before first deploy, open the [Supabase SQL Editor](https://supabase.com/dashboard/project/fzzlaetptbcqqrtqjyxe/sql/new) and run:

```sql
CREATE TABLE IF NOT EXISTS buyers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  company text,
  phone text,
  email text,
  source text,
  notes text,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  target_markets text[] DEFAULT '{}',
  property_types text[] DEFAULT '{}',
  min_price numeric,
  max_price numeric,
  condition_max text,
  min_beds numeric,
  min_baths numeric,
  strategy text,
  target_margin numeric,
  target_roi numeric,
  cap_rate numeric,
  max_rehab numeric,
  financing text,
  proof_of_funds text
);

CREATE TABLE IF NOT EXISTS leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  address text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  zip text NOT NULL,
  county text,
  property_type text,
  beds numeric,
  baths numeric,
  sqft numeric,
  year_built numeric,
  lot_size numeric,
  source text,
  owner_name text,
  owner_phone text,
  owner_email text,
  skip_trace_status text DEFAULT 'pending',
  motivation_signals text[] DEFAULT '{}',
  stage text DEFAULT 'New',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES leads(id) ON DELETE CASCADE,
  arv numeric,
  comps jsonb,
  repair_level text,
  repair_estimate numeric,
  asking_price numeric,
  mao numeric,
  mao_override numeric,
  mao_override_reason text,
  assignment_fee numeric,
  offer_price numeric,
  matched_buyer_ids uuid[] DEFAULT '{}',
  analysis_notes text,
  analyzed_at timestamptz
);

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id uuid REFERENCES leads(id) ON DELETE CASCADE,
  channel text NOT NULL,
  direction text NOT NULL,
  body text NOT NULL,
  ai_generated boolean DEFAULT false,
  motivation_score integer,
  sentiment text,
  consent_status text,
  opted_out boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);
```

Then run `supabase/seed.sql` to load the mock DFW buyers and leads.

---

## 2. Create the Vercel Project

1. Go to [vercel.com](https://vercel.com) → **Add New Project** → Import Git Repository
2. Select your repo
3. **Critical:** Set **Root Directory** to `wholesale-os` — this app lives in a subfolder of the parent repo
4. Framework will auto-detect as **Next.js**
5. Build command: `npm run build` (default, no change needed)
6. Output directory: leave blank (defaults to `.next`)

---

## 3. Set Environment Variables

In Vercel dashboard → Project Settings → Environment Variables:

| Variable | Required | Value / Notes |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL — Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Supabase service role key (server-side only) |
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key |
| `USE_MOCK_ADAPTERS` | Yes | Set to `true` — routes SMS/email to DB only, no Twilio needed |
| `TWILIO_ACCOUNT_SID` | No | Only needed for live SMS |
| `TWILIO_AUTH_TOKEN` | No | Only needed for live SMS |
| `TWILIO_FROM_NUMBER` | No | Twilio number for outbound SMS |

**Do NOT set `NEXT_DIST_DIR`** — that is a local Windows dev workaround only.

---

## 4. Deploy

Push to your main branch or click **Deploy** in the Vercel dashboard. First build takes ~60–90 seconds.

---

## 5. Smoke Test After Deploy

| Route | Expected |
|---|---|
| `/dashboard` | KPI tiles, pipeline funnel, activity feed — all live data |
| `/buyers` | 5 buyers from seed data |
| `/leads` | 20 leads across pipeline stages |
| `/import` | All 5 platforms show "Column map live" |
| `/leads/[id]` | Draft Outreach + Log Inbound buttons, AI scoring works |
| `/deals/new` | Create deal from qualified lead, live MAO calc |
| `/deals/[id]` | Match buyers, generate AI deal summary |

---

## Notes

- `USE_MOCK_ADAPTERS=true` means SMS and email messages log to the `conversations` table only — full flow testable without Twilio
- To enable live SMS: set `USE_MOCK_ADAPTERS=false` and add all three Twilio vars. Requires Twilio 10DLC registration for business messaging.
- The app uses Next.js 14 App Router — no special `vercel.json` needed beyond the root directory setting
