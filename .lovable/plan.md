# Company Resources library

## Current state (blocker)
Stride has no real backend yet. Sign-in is a mock (two hard-coded emails, role kept in the browser), there are no companies, and all data lives in the browser. The brief forbids faking shared storage or permissions that way, so this pass must first add real accounts. Without that step, the library cannot be shared or protected.

## Step 1 - Real accounts and companies (prerequisite)
- Turn on Lovable Cloud (database + sign-in).
- Replace the mock sign-in with real email/password sign-in on the same single screen. Role still comes from the account, never a choice on screen.
- Add companies, company membership, and a separate roles record (rep / manager) per user.
- Seed one demo company with a manager and a rep, plus a second company with one user, so cross-company blocking can be tested.
- Header, Team tab gating and sign-out read the real session. Other existing pages keep their current browser-local data for now.

## Step 2 - The library
Rep:
- "Company Resources" button at the top of Workspace (next to Find client) opening a library page that needs no client selected. Top tabs unchanged.
- Search by title or tag, filter by category. Cards show title, description, category, tags.
- Written guidance opens in Stride; links open the approved HTTPS URL in a new tab.

Manager (same page, extra controls):
- New / Edit dialog: type (guidance or link), title, description, category, tags, optional sales stage, body or URL.
- Status: Draft (default), Published, Archived. Toggles "Visible to reps" and "Approved for AI coaching", both off by default (AI flag is stored only).
- "Preview as rep" switch showing exactly what reps see.

Categories: Sales Process, Ideal Customer Profile, Training, Competitive Intel, Practice.

## Step 3 - Learn and Apply
- Learn: resources whose tags match the call's skipped Sandler gates, each with a reason ("Matches your skipped Pain step").
- Apply: Practice resources and Sales Process checklists matching the client's stage or tags ("Matches your Discovery stage").
- Both: "Browse all resources" link; when nothing matches, only that link — no invented picks.

## Permissions (enforced on the server)
- Reps read only Published + Visible-to-reps resources in their company — for the list, direct links, Learn and Apply.
- Managers create/edit/publish/archive only within their company. Reps cannot edit.
- AI approval never changes who can see a resource.
- Creator and last-updated date tracked. Kept separate from account attachments; one record reused everywhere.

## Verify
Run the five checks from the brief in separate browser sessions (manager, rep, other-company user) and report pass/blocked for each.

## Out of scope
Private uploads, version history, AI retrieval, Analyze integration.

## Technical details
- Tables: companies, company_members(user_id, company_id), user_roles(user_id, role enum), resources(company_id, type, title, description, category enum, tags text[], stage, body, url check https, status enum, visible_to_reps, ai_approved, created_by, updated_at). GRANTs + RLS with security-definer helpers (user_company(), has_role()).
- Resource reads/writes via createServerFn with requireSupabaseAuth; RLS is the real guard.
- Routes: /workspace/resources and /workspace/resources/$rid under the authenticated gate; sign-in moves to Cloud auth; session.ts mock removed and tests updated.
- Tests: visibility rule (rep sees only published+visible), match reasons for stage/tag.
