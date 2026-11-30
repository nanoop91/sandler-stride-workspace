<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- All CRM/client data comes from `src/lib/mock-data.ts` until a real CRM is wired in; swap the source there so pages stay unchanged.
- Accounts, companies and roles live in Lovable Cloud (company_members, user_roles); the browser-cached session in src/lib/session.ts is display-only — every data permission is enforced by RLS and server functions.
- Company Resources use one shared `resources` table read through src/lib/resources.functions.ts; matching rules for Learn/Apply live in src/lib/resources.ts and must stay explicit (tag/stage), never invented.

- Per-rep Google Calendar uses the App User Connector: encrypted keys in app_user_connections via src/lib/googleCalendar.functions.ts; only events whose title names a client are kept (src/lib/calendarMatch.ts) so personal meetings never surface.
- Calendar reads use user/company-keyed query caches and bounded, non-blocking server results; home-only sample matching prevents calendar data from crossing tenants, and OAuth starts only on explicit user action.
- AI transcript grading runs in src/lib/ai/transcript-ai.server.ts behind the authenticated analyzeTranscriptAi server fn; the rep confirms AI clarifications in ImportTranscriptDialog before save, and src/lib/transcript-review.ts is the single place AI output + answers become a Call — keeps prompts/keys server-side and the merge testable.
- Transcript coaching uses the selected call's finalized gates and the explicit gate-to-module catalog in sales-intel.ts for Analyze, Learn, and Apply; never invent lesson URLs or treat unassessed gates as missed.
- Agency administrators are scoped through agency_members, never global user metadata; company access and seat quotas are enforced by database policies/triggers to prevent cross-agency escalation.
- Every call/resource request carries the selected company id and resolves it through RLS; defaulting to the existing company is only for legacy callers, never a browser permission check.
- TenantProvider verifies company access before rendering private pages and remounts their state on switching; cancel/clear query caches and use user/company-scoped browser storage so client data cannot bleed across accounts or tabs.
- Legacy browser data is copied once to the original user's home-company namespace without deleting originals; sample CRM/reporting data is limited to the home context and never populated into other subaccounts.
- Agency administration remains reachable without a client company; its authenticated RPCs independently verify agency membership, so first-client setup cannot bypass tenant access.
- Roster assignment uses agency-checked database RPCs with serialized per-rep updates; only confirmed reps in the same agency or unassigned accounts can move, and historical calls stay in their original company.
- Executive portfolio reads verify agency membership before using the caller's RLS client; paginated saved-call projections feed pure rollups, excluding unassessed gates and browser-only CRM/cookbook data so reporting cannot invent shared performance.
- CRM setup drafts hold only nonsecret per-company/provider configuration, restricted through managed_company_ids and authenticated server functions; previews never populate Accounts or claim synchronization, so setup without credentials cannot leak tenant data or invent live CRM records.
- Resource files live in the private resource-files bucket under <company_id>/<uuid>/<name>, recorded as append-only versions in resource_files; downloads use short-lived signed URLs from getResourceFileUrl so storage RLS, not the browser, decides who can read them.
- Cookbooks are per rep per company in the cloud `cookbooks` table (src/lib/cookbook.functions.ts); localStorage is only a cache synced by CookbookSync. Managers may change only targets/weights of existing rep behaviors (applyManagerTargets) — reps own their recipe and logs.
- Agency invitations live in agency_invitations, reachable only through security-definer RPCs (create/list/revoke/preview/accept); acceptance requires a confirmed account whose email matches, and pending invites count against subaccount seats — so invite links can't escalate access or oversell seats. Stride never emails links; admins share them.
