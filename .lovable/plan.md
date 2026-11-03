# Buyer Personality (DISC) for each client

## What you'll see
1. **DISC badge at the top of each workspace**, next to the stage badge: e.g. "D · Dominant" with a secondary like "/ C · Conscientious". Each type has its own color (D red, I yellow, S green, C blue). Clicking it opens a small picker so the rep can set or change the primary and secondary type. A small "auto" tag shows when the type was guessed from a call.
2. **Buyer Personality card at the top of the Apply tab**, above the battlecards:
   - Header: type name + one-line summary of how this buyer thinks
   - **Do** list and **Don't** list (side by side)
   - **Selling strategies** (how to run each Sandler step with this person)
   - **Email & communication tips** (length, tone, subject lines, pace)
   - When a secondary type is set, a short "Also leans ___" section adds 2-3 tips from that type.

## How the type is set
- **Rep sets it** via the badge picker (saved per client in the browser).
- **Auto-guess from imported transcripts**: when a call is imported, Stride scores the buyer's lines with simple keyword cues (e.g. "bottom line / now / results" for D, "excited / team / love" for I, "process / comfortable / take time" for S, "data / details / specifics" for C) and suggests primary + secondary.
- A rep's manual choice always wins over the guess.
- Sample clients get a starting type so the demo isn't empty (e.g. Brightline's Sarah = D/C).

## Humantic (later step)
- Add a "Humantic AI" option to the Integrations window now (simulated, like the calendars).
- A real link later needs your Humantic API key; Stride would then fill the DISC type and tips from Humantic instead of the keyword guess.

## Not included yet
- No live Humantic or AI profiling; the guess is keyword-based, like the current transcript analysis.
- Saved in this browser only, not shared with teammates.

## Technical details
- New `src/lib/disc.ts`: `DiscType`, profile content per type (summary, dos, donts, strategies, email tips, color token), `guessDisc(transcript, repName)`, and a `useClientDisc(clientId)` hook (localStorage, manual > guessed > default).
- Add `disc?: { primary; secondary? }` defaults in `src/lib/mock-data.ts`.
- Add DISC color tokens (`--disc-d/i/s/c`) in `src/styles.css`.
- New `src/components/DiscBadge.tsx` (pill + popover picker) and `src/components/BuyerPersonalityCard.tsx`.
- `src/routes/workspace.$id.tsx`: badge in header; card at top of Apply; pass guess from the latest imported call.
- Test `src/test/disc.test.ts`: D-heavy transcript guesses D; manual choice overrides guess.
