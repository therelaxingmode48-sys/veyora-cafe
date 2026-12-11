# Veyora Cafe

Next.js 15 + Supabase + Vercel. All 9 phases are written: auth/profiles, public cafe (walkable floor, chat, friends, moderation), private rooms (invites, roles, notes, voice/video), AI Agent Hub (OpenRouter), Workspace (boards, docs, whiteboard, planner, files, consent-based AI meeting summaries).

## Setup (about 15 minutes)
1. **Supabase**: create a project. SQL Editor: paste and run `supabase/ALL_IN_ONE.sql` (or the files in `supabase/migrations/` in order 0001 to 0012).
2. Supabase **Authentication > Providers**: email enabled. **Realtime settings**: turn "Allow public access" OFF.
3. Supabase **Authentication > URL Configuration**: Site URL = your Vercel URL; add `<your URL>/auth/callback` as a redirect.
4. Push this folder to GitHub, import in **Vercel**. Add environment variables from `.env.example`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL` (required); `SUPABASE_SERVICE_ROLE_KEY` and `OPENROUTER_API_KEY` (required for AI; server-only, mark Sensitive in Vercel), `OPENROUTER_MODEL` (optional, default `openrouter/auto`), `LIVEKIT_*` (optional, enables voice/video). Deploy.
5. Sign up, then make yourself admin in the SQL Editor: `update profiles set role = 'admin' where username = 'YOUR_USERNAME';`

Local: `cp .env.example .env.local`, fill it in, `npm install`, `npm run dev`.

## AI design (Phase 4)
- Provider: OpenRouter (OpenAI-compatible). Key and model live only in server env vars. Change model any time with `OPENROUTER_MODEL`.
- 9 agents (assistant, research, writing, coding, design, business, study, marketing, planning), personal chats and a shared Room AI per private room.
- Team tasks: planner splits a goal into 2-5 steps, **you approve the plan**, one agent runs per request (fits Vercel time limits), a final review combines results, download as .md.
- Agents write text only. They have no tools, so they cannot send, buy, browse or read files; prompts forbid claiming otherwise. Every call is logged in `usage_ledger`, tasks in `agent_task_logs`.
- Daily limits per plan (UTC): free 20, plus 100, pro 400, business 1500 calls (`src/lib/ai/engine.ts`).
- All AI writes use the service role on the server; the browser can only read its own data.
- Tasks advance only while the task page is open (no background workers on Vercel). Add Vercel Cron or Inngest later if you want closed-tab runs.
- Team tasks can attach an uploaded .txt/.md file as context.

## Workspace design (Phase 5)
- `items` table holds boards, docs and whiteboards (jsonb), personal or shared with a private room. Edits use a version number: a conflicting save is rejected, never silently overwritten. Whiteboard strokes are merged by id, so two people can draw at once.
- Whiteboard strokes sync live over a private Supabase Realtime channel (membership enforced by database policy) and autosave.
- Files: private Storage bucket `files` (10 MB, pdf/txt/md/png/jpg/webp/docx). Uploads go straight from the browser into your own folder; downloads go through the server, which checks access and issues a 60-second link.
- AI meeting summary: only runs if **every** room member has opted in; reads the last 100 room messages; uses the requester's daily AI quota.
- Not built: real-time co-typing in documents, file previews, per-file sharing outside rooms.

## 2D / 3D world (Phase 6)
- Cafe page has a 2D map and a 3D cafe (React Three Fiber). Switch any time; your choice is saved. Both share one live presence channel, so 2D and 3D visitors see each other, with emotes.
- 3D: third-person camera, tap-to-walk or WASD, tables are doors to rooms (fade transition), the coffee bar sends a ☕ emote, name tags above avatars.
- Customise in Settings: avatar colour, hat (others see it), plus your own cafe environment (cozy, night, garden, library) and decorations. Environment and decor are personal views for now; shared room themes can come later.
- Performance: low-power mode (settings or the button under the 3D view) lowers resolution, removes shadows and anti-aliasing, simplifies shapes and caps visible avatars. Devices without WebGL fall back to the 2D map automatically. The 2D map always works.
- Not built: custom user-made environments, hats in the 2D map, avatars walking inside private rooms.

## Entertainment design (Phase 7)
- Multiplayer **quiz** (up to 20 players, host controls the pace; built-in questions or 5 AI-written ones) and **chess** (rules enforced server-side with chess.js; auto-queen promotion). Join by 6-letter code or the open-lobby list; games are separated by age group. Correct answers are stored server-only and are revealed by the host, so players cannot read them from the browser.
- **Events** (meetup, competition, study, party): max 5 upcoming per host, age-group only, reportable to moderators. **Weekly leaderboard** from correct quiz answers.
- **Gifts**: free digital gifts to accepted friends, max 5 per day (paid gifts come with Phase 8).
- **Watch / listen** in private rooms: only YouTube and Spotify links are accepted and only their official embed players are used (no file hosting, no ripping), so licensing stays with those services. Playback is not synced yet. Direct music-library integrations need provider licences and accounts and are not included.
- Not built: tournaments with brackets, chess clocks/time controls, spectator chat, automatic cleanup of old games (add a Supabase cron to delete finished games after a week).

## Payments design (Phase 8)
- **Stripe Checkout** (hosted by Stripe): the app never sees card numbers. Nothing is charged until the user ticks the confirm box on `/billing/confirm` and then completes Stripe's own page. Amounts and prices are decided on the server (`src/lib/plans.ts`), never taken from the browser.
- **Plans** Free / Plus / Pro / Business are monthly subscriptions. The user's `tier` is changed **only by the Stripe webhook** after Stripe confirms payment; cancellations and failures move them back to free. AI credits (one-time packs) and paid themes are granted the same way. Every webhook write is idempotent.
- **Enforced on the server**: AI calls per day, private-room limit, Plus-only customisation, Pro-only advanced agents and team tasks. Credits are used when the daily AI limit is reached.
- **Marketplace**: official themes (free or paid) plus community themes submitted by users, reviewed on the `/mod` desk. Community items are free only: paid creator sales and payouts need Stripe Connect and are **not** built. Not built: premium events, paid gifts, Business team-admin tools.
- Prices (`src/lib/plans.ts`) are placeholders. Refunds, invoices and tax are handled in the Stripe dashboard.

### Stripe setup
1. Stripe dashboard (test mode first): copy the secret key to `STRIPE_SECRET_KEY` in Vercel.
2. Developers > Webhooks > add endpoint `https://YOUR-SITE/api/stripe/webhook` with events `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`. Copy its signing secret to `STRIPE_WEBHOOK_SECRET`.
3. Settings > Billing > Customer portal: enable it (needed for "Manage subscription").
4. Redeploy. Test with card 4242 4242 4242 4242. Leave the keys empty and payments stay off, with clear messages in the UI.

## Admin (Phase 9)
- `/admin` is for **admins only**; `/mod` (reports desk, theme review) is for moderators and admins. Every action is a database function that re-checks the caller's role, so the UI is not the only guard.
- Tabs: overview analytics, user search with role changes / bans (24h to permanent) / unban / unmute, private-room list with delete (admins can see rooms exist but cannot read their messages or files), recent public messages with delete, AI usage per day and top users, subscription counts, and a security log of every moderator and admin action.
- Banned accounts are redirected to `/banned` on every page and cannot post (the same check as mutes). Admins cannot ban admins or change their own role.
- Sign-in attempts and auth errors are in Supabase Dashboard > Authentication > Logs; payments and refunds are in Stripe.

## Deployment summary
1. Supabase: create project, run `supabase/ALL_IN_ONE.sql`, turn **off** Realtime "Allow public access", set Auth URL configuration.
2. Vercel: import the repo, add env vars (table below), deploy. 3. Sign up, then promote yourself: `update profiles set role = 'admin' where username = 'YOUR_USERNAME';` 4. Optional: OpenRouter key (AI), Stripe keys + webhook (payments), LiveKit keys (voice/video).

| Variable | Needed for | Public? |
|---|---|---|
| NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SITE_URL | everything | yes |
| SUPABASE_SERVICE_ROLE_KEY | AI, games, billing, files (server only) | **no** |
| OPENROUTER_API_KEY, OPENROUTER_MODEL | AI agents | **no** |
| STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET | payments | **no** |
| LIVEKIT_URL, LIVEKIT_API_KEY, LIVEKIT_API_SECRET | voice/video | **no** |

## Test checklist
- Billing: buy Plus with a Stripe test card, confirm the plan changes only after the webhook; cancel in the portal; buy AI credits and use them past the daily limit; buy a theme, equip it in Settings, see it in 3D; submit a community theme and approve it as a moderator; confirm free accounts are blocked from advanced agents, team tasks and Plus customisation.
- Fun: host a quiz and play from two accounts; play chess from two accounts; host an event and join/report it from another; send a gift; share a YouTube and a Spotify link in a private room.
- 3D: toggle 2D/3D, walk around, click a table, change hat/colour/environment in Settings, test low-power mode on a phone, open the cafe from a 2D and a 3D browser at once.
- Workspace: make a board, doc and whiteboard; open a room workspace from two accounts and draw together; upload a .txt and attach it to an AI team task; consent from every member and run a meeting summary.
- AI: open Agent Hub, chat with an agent; create a team task, approve the plan, watch steps finish, download the result; open Room AI in a private room from two accounts.
- Sign up two accounts (use two browsers): both appear on the cafe floor, see each other's avatar and emotes.
- Chat in a public room; report a message from account B, resolve it at `/mod` as admin.
- Send a friend request, accept it, see Online status.
- Create a private room, copy an invite link, join from account B, chat, edit notes, open Voice/video.
- Confirm a teen account never sees adult rooms, people or avatars.

## Known gaps (honest list)
- **Nothing has been built or run yet.** Everything was written without being able to install packages or execute code. Expect a handful of type or runtime fixes on the first `npm run build`. See `TESTING.md`.
- Moderation: no automatic word/image filtering, no appeals flow, no reporting inside private rooms, no auto-cleanup of old games.
- Safety: age is self-declared (no age verification); get legal advice per country before opening to real strangers, especially around minors.
- Product: no real-time co-typing in docs, no synced watch-party playback, no paid creator payouts (Stripe Connect), no premium events or paid gifts, Business team-admin tools not built, hats not shown in the 2D map, AI tasks only advance while the task page is open.
- Rate limiting exists on chat, gifts, events and AI usage; other server actions rely on Supabase/Vercel platform limits. Add Upstash or Vercel WAF rules before a large launch.
