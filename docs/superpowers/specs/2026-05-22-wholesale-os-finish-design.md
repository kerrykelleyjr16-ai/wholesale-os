# Wholesale OS — Finish Line Design
**Date:** 2026-05-22  
**Scope:** Dashboard (Sprint 3) + AI features (Sprint 2 backfill) + Twilio SMS + Skip trace interface

---

## 1. Dashboard (`/dashboard`)

**Stat tiles (5):**
1. Total Leads — all leads count
2. Active Deals — all deals count  
3. Active Buyers — buyers where `active=true`
4. Potential Fees — sum of `assignment_fee` from open deals
5. Closed Deals + Fees Earned — count + sum from leads in `Closed`/`Assigned` stage

**Pipeline Funnel:** All 11 stages with lead counts + proportional horizontal bars. Clickable rows → `/leads?stage=X`.

**Recent Deals:** Last 5 deals with address, ARV, fee, repair badge. Links to `/deals/[id]`.

**Activity Feed:** Derived from `leads.created_at` (last 5) + `deals.analyzed_at` (last 5), merged, sorted, top 8. No schema changes.

---

## 2. AI Outreach Draft (Sprint 2 backfill)

**Route:** `POST /api/leads/[id]/draft-outreach`  
**Input:** `{ channel: 'sms' | 'email' }`  
**Output:** `{ draft: string, subject?: string }`  

Claude (`claude-sonnet-4-6`) receives lead's address, motivation signals, owner name, channel. SMS ≤160 chars. Email parsed into subject + body. Falls back to mock if `ANTHROPIC_API_KEY` missing.

UI: "Generate Draft" button added to the outreach panel in lead detail. Populates editable textarea on response.

---

## 3. AI Deal Summary (Sprint 2 backfill)

**Route:** `POST /api/deals/[id]/summary`  
**Input:** none  
**Output:** `{ summary: string }`

Claude receives full deal snapshot + top matched buyers. Returns 3–4 sentence deal brief. Displayed inline in the deal detail buyer matching card.

UI: "Generate Deal Summary" button enabled when match has run or `matched_buyer_ids` exist. Shows summary below.

---

## 4. Twilio SMS

**Route:** `POST /api/leads/[id]/send-message`  
**Input:** `{ body: string, channel: 'sms' | 'email', aiGenerated?: boolean }`

Server-side route: logs conversation to Supabase, sends via Twilio if `TWILIO_ACCOUNT_SID` + `TWILIO_AUTH_TOKEN` + `TWILIO_FROM_NUMBER` are set + lead has `owner_phone`. Falls back gracefully if not configured.

Lead detail updated to call this route instead of direct Supabase insert.

---

## 5. Skip Trace Interface

Provider-ready adapter with env-var routing. `SKIP_TRACE_PROVIDER=mock` (default) returns fake data. `SKIP_TRACE_PROVIDER=batch` + `SKIP_TRACE_API_KEY` will route to BatchSkipTracing (stub, not yet implemented). Interface preserved.

---

## Env Vars Required

```
ANTHROPIC_API_KEY=     # already set
TWILIO_ACCOUNT_SID=    # user to add
TWILIO_AUTH_TOKEN=     # user to add
TWILIO_FROM_NUMBER=    # user to add
SKIP_TRACE_PROVIDER=mock   # default
SKIP_TRACE_API_KEY=    # for future BatchSkipTracing
```

---

## Subagent Split (no file conflicts)

| Agent | Files |
|---|---|
| Agent 1 — Dashboard | `src/app/dashboard/page.tsx` |
| Agent 2 — Lead AI + integrations | `src/app/api/leads/[id]/draft-outreach/route.ts`, `src/app/api/leads/[id]/send-message/route.ts`, `src/lib/adapters/sms.ts`, `src/lib/adapters/skipTrace.ts`, `src/app/leads/[id]/page.tsx` |
| Agent 3 — Deal AI | `src/app/api/deals/[id]/summary/route.ts`, `src/app/deals/[id]/page.tsx` |
