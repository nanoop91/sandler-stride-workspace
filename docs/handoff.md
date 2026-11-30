# Stride — Client Handoff & Deployment Guide

Prepared for: Growth Mindset Sales (Sandler) · Published app: https://mercury-client-compass.lovable.app

---

## 1. What Stride is

Stride is an AI sales-enablement platform for SMB sales teams following the Sandler methodology. One sign-in screen serves every user; what each person sees is decided by their role and company membership in the backend, never by the browser.

Top navigation: **Dashboard · Accounts · Workspace**, plus **Team** (managers) and **Agency / Portfolio** (agency administrators).

## 2. Architecture overview

| Layer | Technology |
| --- | --- |
| Front end | React 19, TanStack Start (file routes in `src/routes`), Tailwind CSS v4 |
| Backend | Lovable Cloud: database, authentication, private file storage, server functions |
| AI | Lovable AI Gateway (server-side only; no AI keys in the browser) |
| Tests | Vitest (`bun run test`) |

### Tenancy model

```text
Agency (Growth Mindset Sales)
 ├── Agency administrators  → agency console, seat pool, Executive Portfolio
 └── Client subaccounts (companies)
      ├── Client managers   → Team tab, Company Resources publishing, CRM setup
      └── Sales reps        → Dashboard, Accounts, Workspace, own cookbook & calls
```

- Every private table is protected by row-level security; each request carries the selected company and is re-checked in the database.
- Agency admins switch between client subaccounts from the top bar; caches and browser storage are scoped per user and company so data never bleeds between tenants or tabs.
- Seat quotas and roster moves are enforced by database triggers and agency-checked functions.
- Historical calls stay in the company where they were recorded, even when a rep is moved.

### Where data lives

| Data | Storage |
| --- | --- |
| Accounts, roles, company & agency membership | Lovable Cloud |
| Analyzed calls + rep confirmations | Lovable Cloud (`calls`) |
| Rep cookbooks (behaviors, targets, weights, daily logs) | Lovable Cloud (`cookbooks`), browser cache only |
| Company Resources + file versions | Lovable Cloud (`resources`, `resource_files`, private `resource-files` bucket) |
| CRM setup drafts (no credentials) | Lovable Cloud |
| Google Calendar connections | Lovable Cloud, encrypted per rep |
| Client list (sample/manual/imported), Kanban stages, per-client cookbook tallies, Pursuit Navigator answers, manual events | Browser only (until live CRM is connected) |

## 3. Feature inventory

- **Dashboard** — Momentum score (weighted progress against each rep's own cookbook), weekly/monthly cookbook tracker, calendar, Today / Next Steps drawer, pipeline, Growth Academy recommendations, AI bar. Core cards can be reordered and resized.
- **Accounts** — table and Kanban views, manual client entry, CSV/Excel importer (column mapping, validation, duplicate skip, 2,000-row cap).
- **Workspace** — client info and stats, AI synopsis, next steps, persistent Pursuit Navigator scorecard, DISC buyer guidance, client cookbook logging, and three tabs:
  - **Learn** — Growth Academy modules and Company Resources matched by explicit tag/stage.
  - **Apply** — playbooks, DISC guidance, matching resources.
  - **Analyze** — AI transcript grading across seven Sandler gates, quotes, moments, talk ratio, next steps, rep clarification cards, and "Review in Learn" coaching links for missed gates.
- **Team (managers)** — real rep roster with week/month Momentum, accomplishments, expandable cookbooks, and **Adjust Targets** (managers change targets/weights only; reps own their behaviors and logs).
- **Company Resources** — manager publishing, archive, rep visibility, search; file uploads up to 25 MB (PDF, Office, text/CSV, images) with version history and 5-minute signed download links.
- **Integrations** — Google Calendar (live, per rep, client-titled meetings only); HighLevel/HubSpot setup drafts with stage mapping preview; other providers shown as demos.
- **Agency console** — seat pool and allocation, subaccount creation, rep assignment/deactivation/reactivation.
- **Executive Portfolio** — cross-subaccount performance, prior-period comparison, Sandler gate heat map, coaching priorities, rep drilldown. Transcript content is never exposed.

## 4. Day-1 activation checklist

### 4.1 First agency administrator
1. Tiffany (`tiffany.koettel@sandler.com`) signs up on the Stride sign-in screen and confirms her email.
2. The development team (or an existing admin) grants her agency administrator access for Growth Mindset Sales.
3. Set the agency seat pool size, then allocate seats to each client subaccount in **Agency**.

> Note: invitation emails are not built yet — users must create an account before they can be assigned.

### 4.2 Google Calendar — allow outside accounts
Currently Google blocks non-organization accounts (`Error 403: org_internal`).
1. Google Cloud Console → **APIs & Services → OAuth consent screen**.
2. Change **User type / Audience** from *Internal* to *External*.
3. While in *Testing*, add each rep under **Test users** (max 100); or **Publish app** for open use (Google may require verification for the calendar read scope).
4. Confirm the authorized redirect URI still matches the published Stride URL.
5. Reps connect from **Integrations → Google Calendar → Connect**. Stride never redirects to Google automatically.

Alternative: keep *Internal* and have reps use accounts in the owning Google Workspace domain. Ownership of the Google Cloud project can be transferred to the client at handoff.

### 4.3 Live CRM (GoHighLevel or HubSpot)
Setup drafts and stage mapping are already saved per company. To go live, provide:
- **HighLevel:** location ID + private integration token (contacts & opportunities read scopes).
- **HubSpot:** private app access token (CRM objects read scopes).

Then: secure credential storage, connection test, pipeline import into Accounts, and sync are built. Until then, Accounts never claims to be synchronized.

### 4.4 Sandler Growth Academy lesson links
Recommendations open https://growthacademy.sandler.com/. Supply direct lesson URLs and they are added to the gate-to-module catalog in `src/lib/sales-intel.ts` — no other page changes required.

### 4.5 Pursuit Navigator — official criteria
The working scorecard uses six starter criteria. Provide the official 19 criteria, stage (Early/Mid/Late), weights, and mitigation guidance to complete: full criteria, mitigation fields, cloud persistence, and manager review.

### 4.6 Humantic AI (optional)
Requires a business-domain account and enterprise/partner API tier. If licensed, supply the API key; real DISC profiles then replace the current guidance in the Buyer Personality card.

## 5. Demo click-path

**A. Sales rep**
1. Sign in → Dashboard: Momentum, log a cookbook activity.
2. Accounts → switch Table/Kanban → open a client.
3. Workspace → review Pursuit Navigator and DISC badge.
4. Analyze → Import transcript → answer clarification cards → save.
5. Click **Review in Learn** on a missed gate.

**B. Client manager**
1. Team → expand a rep → **Adjust Targets** → save.
2. Workspace → Company Resources → publish a resource with an attached file.
3. Integrations → CRM setup draft and stage mapping preview.

**C. Agency administrator**
1. Top-bar switcher → move between client subaccounts.
2. Agency → seats and roster.
3. Portfolio → heat map, coaching priorities, rep drilldown.

## 6. Operations

- **Publishing:** changes go live from Lovable's **Publish** button; preview and published app share one backend.
- **Secrets:** stored in Project Settings → Secrets (Google OAuth client, encryption key). Never commit keys.
- **Tests:** `bun run test` covers importer, transcript review merge, resources/file versions, cookbook sync rules, tenancy and portfolio rollups.
- **Architecture rules:** see `AGENTS.md`; open work in `roadmap.md`.

## 7. Open items & presentation discussion

| Item | Waiting on |
| --- | --- |
| Google Calendar for external accounts | Consent screen set to External |
| Live HighLevel/HubSpot sync | Client CRM credentials |
| Pursuit Navigator 19 criteria | Client criteria + weights |
| Growth Academy deep links | Lesson URLs at handoff |
| Humantic AI | Enterprise API key |
| Invitation emails / pre-signup assignment | Not yet built (in scope) |
| Shared CRM / Pursuit data in agency rollups | Cloud persistence of browser-only data |
| Zoom, Teams, Outlook, Gmail, Fathom | Provider apps / scope decisions |
| Resource semantic search (RAG) | Phase 2 |
