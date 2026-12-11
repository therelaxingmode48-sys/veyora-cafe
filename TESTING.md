# Veyora Cafe: testing report

**Status: static checks only. No runtime testing has been done.** The code was written in an environment with no network, so `npm install`, `npm run build`, the unit tests and every browser/database test below are still to be run by you after deploying. Nothing here should be read as "tested and working".

## 1. Static integration checks run on the whole project (all 9 phases)
| Check | Result |
|---|---|
| Every import and imported name resolves to a real file and export | Pass (0 problems) |
| Every app page/route is covered by the login middleware (except public: landing, login, signup, join, banned, auth, api) | Pass (none missing) |
| Every database table has Row Level Security enabled | Pass (0 tables without RLS) |
| Foreign keys only reference tables created earlier in the migration order | Pass |
| Database functions are defined before first use | Pass (one report, `is_muted`, is a false alarm: created in 0005, redefined with `create or replace` in 0012) |
| Every `process.env` variable used is listed in `.env.example` | Pass |
| No client component reads a secret env var or imports server-only modules (service role, Stripe) | Pass |
| `"use server"` files export only async functions | Pass |
| Every page checks that the user is signed in | Pass |
| Internal links and redirects point to existing routes | Pass after review: the script listed 13 items, all false alarms (dynamic URL templates like `/workspace/${path}/${id}`, and middleware matcher patterns) |

## 2. Unit tests written (not yet run)
`npm test` runs `src/lib/media.test.ts` (media link allow-list: YouTube/Spotify only, bad hosts and IDs rejected) and `src/lib/plans.test.ts` (plan limits and prices increase with each tier, Free has no paid perks, credit packs valid). These cover pure logic only. Not covered by automated tests: UI, database policies, Stripe, AI, realtime.

## 3. Manual test plan to run after deploy (in this order)
**Auth and profiles:** sign up two accounts (one teen DOB, one adult DOB) in two browsers; under-13 DOB must be rejected; email confirmation link lands on the dashboard; settings save.
**Age separation (most important):** the teen account must never see adult rooms, people, friend search results, events, games, leaderboard rows, or avatars on the cafe floor, and vice versa.
**Cafe (2D and 3D):** both accounts appear on the floor; emotes show; toggle 2D/3D; low-power mode; a browser without WebGL falls back to 2D; tap a table to enter its room.
**Chat safety:** rapid-send 6 messages in 10 seconds (6th must be refused); report a message; block a user (their messages disappear both ways); resolve the report on `/mod`; mute a user for 24h (they cannot post).
**Friends:** request, accept, online dot (respects "show my online status"), remove.
**Private rooms:** create, invite link (join from account B), wrong-age join refused, add friend directly, promote/remove, notes, leave, host delete; a non-member must not be able to open the room URL.
**Voice/video:** with LiveKit keys, two members connect; without keys the page says it is not configured.
**AI:** each agent replies; advanced agents and team tasks blocked on Free with a clear message; team task plan needs approval before running; closing the tab pauses it; daily limit reached then credits are consumed; Room AI visible to all members; AI errors show a message (try with the key removed).
**Workspace:** board, doc (+AI suggestion), whiteboard live between two accounts, planner, file upload/download/delete (a non-member must not get a download link), AI meeting summary refused until every member consents.
**Entertainment:** quiz with two accounts (answers hidden until reveal), chess (illegal move refused, out-of-turn refused, resign), event create/join/report, gift to friend (6th in a day refused, non-friend refused), YouTube/Spotify share (a non-allowed link refused).
**Billing (Stripe test mode):** confirm page requires the tick box; plan changes only after the webhook; cancel in the portal returns to Free; credit pack adds credits once even if the webhook is re-sent; paid theme appears under Owned and can be equipped; with no keys all purchase buttons are off.
**Admin:** a normal user gets redirected away from `/admin` and `/mod`; admin can search users, set role, ban (banned user is redirected to `/banned` on every page and cannot post), unban; room delete; AI usage and logs show the actions you just did; admins cannot ban admins or change their own role.
**Security spot checks:** try to read another user's rows with the browser console and the anon key (should return nothing); confirm the browser network tab never shows the service role, OpenRouter, Stripe or LiveKit secrets; confirm Realtime "Allow public access" is off and a user cannot subscribe to the other age group's `cafe:` channel.
**Performance:** Lighthouse on the landing page and cafe page on a mid-range phone; 3D low-power mode should hold a steady frame rate; check Vercel function timings for AI calls (limit is 60s).

## 4. Known risks to watch on first run
First build may show TypeScript errors (code never compiled). Supabase embedded joins (`profiles(...)` inside selects) depend on foreign keys and may need hints in a few places. Realtime private channels need the RLS policies from migrations 0004, 0006 and 0008. The 3D scene uses React Three Fiber 9 / drei 10 with React 19; if a version conflict appears, pin versions together. Stripe API version differences (subscription period fields) are handled defensively but untested.

_Generated 2026-12-09_
