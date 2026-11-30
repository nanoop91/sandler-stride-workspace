# Roadmap

## Open
- CRM Option A completion: secure credential connection, live pipeline verification and synchronization for HighLevel/HubSpot await CRM access/credentials; current phase saves nonsecret setup drafts only.
- 2. Pursuit Navigator: full 19 criteria, mitigation fields, saved to database, manager review (needs the 19 criteria list)
- Growth Academy direct lesson URLs: internal information unavailable until client handoff; recommendations open the Academy homepage meanwhile.
- Agency onboarding: invitation emails and manager-role assignment; current roster console assigns confirmed existing sales reps only.
- Shared CRM/cookbook/Pursuit reporting: move browser-only data into shared storage before adding these metrics to agency rollups.
- First agency administrator: tiffany.koettel@sandler.com needs a Stride account before access can be assigned (no existing account found; no invitation sent).
- Google Calendar live OAuth verification: blocked by Google org_internal (OAuth owner must allow External users or use an organization account); safeguards are enabled, but live event readback awaits successful consent.
- 7. GoHighLevel live sync, Humantic API
- Handoff docs: done (docs/handoff.md); update as open items close.

## Done
- Cloud cookbooks: each rep's own behaviors, targets, weights and daily logs saved per company across devices; Team tab shows real reps with manager target/weight adjustments. Per-client workspace tallies remain browser-only.
- 6. Company Resources file uploads: private per-company storage, 25 MB PDF/Office/text/image files, replacing a file keeps older versions, short-lived download links; rep access limited to published, rep-visible resources. Unit tests pass; live upload in the browser not yet exercised.
- Google Calendar safety re-enablement: explicit popup consent, reconnect states, bounded non-blocking reads, user/company-isolated caches, refresh control, and all-day handling; 28 tests passed and a temporary rep used Dashboard/Accounts/Workspace and saved a manual event without Calendar consent. No background HTTP schedules exist. Live OAuth verification remains blocked by the provider's organization-only audience.
- HighLevel/HubSpot setup drafts: manager/agency-admin-only company-scoped cloud settings, editable example stage mappings and mapping preview; verified permissions, provider/company isolation, save/reload, and mobile dialog. No credentials stored, live requests, imported records, or writeback.
- 4c. Executive portfolio: cross-subaccount saved-call performance, prior-period comparisons, gate heat map, coaching priorities and rep drilldowns; verified agency access isolation, filters/reload and mobile layout. Browser-only CRM/cookbook/Pursuit metrics excluded.
- 4b. Agency console: seat pool/allocation editing, first-client creation, paginated rosters, existing rep assignment and same-agency moves, activation/deactivation; verified live quota/security tests and desktop/mobile flow. No billing changes or invitation emails.
- Agency subaccount switcher: authenticated admin selection, isolated call/resource requests and user/company browser data; verified switching, saved-call separation, foreign-agency rejection, reload and independent tabs on desktop/mobile.
- 4a. Agency foundation: agency-scoped admin memberships, subaccount seat quotas, database access isolation, tenant-scoped calls/resources functions, and validated subaccount selection service.
- Growth Mindset Sales agency created; seat pool remains unallocated until seat quantities are provided.
- 3. AI transcript analysis with rep confirmation, cloud-saved calls and role-access verification; missed-gate coaching links from Analyze to Learn.
- 1. CSV / Excel client importer on Accounts (mapping, preview, duplicate skip).
- Company Resources library with real accounts, companies and roles.
- Rename "Completion score" to "Momentum".
- Ground the runner mark on the wordmark baseline.
