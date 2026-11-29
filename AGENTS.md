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
- AI transcript grading runs in src/lib/ai/transcript-ai.server.ts behind the authenticated analyzeTranscriptAi server fn; the rep confirms AI clarifications in ImportTranscriptDialog before save, and src/lib/transcript-review.ts is the single place AI output + answers become a Call — keeps prompts/keys server-side and the merge testable.
- Transcript coaching uses the selected call's finalized gates and the explicit gate-to-module catalog in sales-intel.ts for Analyze, Learn, and Apply; never invent lesson URLs or treat unassessed gates as missed.
- Agency administrators are scoped through agency_members, never global user metadata; company access and seat quotas are enforced by database policies/triggers to prevent cross-agency escalation.
- Every tenant-aware call/resource request resolves an explicit company id through RLS, defaulting to the user's existing company for compatibility; UI switching must also isolate caches and browser-local CRM/cookbook state before release.
