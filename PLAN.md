# Veyora Cafe: Architecture and Plan

## 1. Architecture

One Next.js (App Router, TypeScript) app, one Supabase project (Postgres, Auth, Realtime, Storage).

- **Modules** live in `src/modules/<name>` (cafe, rooms, agents, workspace, fun, world, market, billing, admin). Each owns its UI, server actions and queries.
- **Shared**: `src/lib` (supabase clients, validation with zod, rate limit, logger), `src/components/ui` (design system), `src/app/(app)` (authenticated shell with one nav).
- **Server only**: AI keys, payments, moderation, background jobs. Browser gets only `NEXT_PUBLIC_*` values.
- **Realtime**: Supabase Realtime (chat, presence). **Voice/video**: LiveKit (needs account).
- **AI**: provider-agnostic `AgentRuntime` interface; tools are allow-listed per agent; every run writes `agent_task_logs`; consequential actions pause as `awaiting_approval`.
- **3D**: React Three Fiber, lazy loaded, with low-performance mode and permanent 2D fallback.
- **Security**: RLS on every table, role checks in `profiles.role` + `memberships`, age bands enforced in SQL policies, rate limits on writes, audit log for admin actions.

## 2. Schema map (by phase)

| Phase | Tables |
|---|---|
| 1 | profiles, avatars, user_settings |
| 2 | communities, rooms, room_members, messages, friendships, blocks, reports, moderation_actions |
| 3 | private_rooms, room_invites, room_notes |
| 4 | agents, agent_conversations, agent_messages, agent_tasks, agent_task_steps, agent_task_logs, agent_approvals, usage_ledger |
| 5 | boards, board_cards, documents, whiteboards, files, meeting_summaries (with consent table) |
| 6 | world_maps, world_objects, avatar_items, user_inventory |
| 7 | games, game_sessions, events, event_attendees, gifts |
| 8 | plans, subscriptions, credit_balances, listings, orders (payment provider holds card data, never us) |
| 9 | audit_log, admin_roles, security_events |

Phase 1 tables are in `supabase/migrations/0001_foundation.sql`.

## 3. Dependencies

Auth/profiles → everything. Friends/blocks/age bands → public rooms. Rooms → agents in rooms, workspaces, world. Usage ledger → subscriptions. Moderation (Phase 2) must ship before any stranger contact is enabled.

## 4. Risks and external services

- Child safety and age assurance: needs legal review per country before public launch.
- Moderation at scale: needs a classifier service plus human review.
- Voice/video: LiveKit account. AI: model API key. Payments: Stripe account. Music/video: licensed providers only.
- 3D performance on low-end phones: budget assets, lazy load.
- Agent safety: no unrestricted tools, approval gates, per-plan usage caps.

## 5. Design system

Cream `#FAF3E8`, beige `#EADBC8`, coffee `#4B2E1E`, accent caramel `#B7793F`. Serif display (Fraunces), sans body (Inter). 12px radius cards, soft shadows, WCAG AA contrast, 44px touch targets, mobile first.

## 6. Phase plan

Build Phases 1 to 9 in order; each ends with review, tests, desktop and mobile check, docs update, then this tracker.

## 7. Progress tracker

| Phase | Status |
|---|---|
| Planning and architecture | Done (this file) |
| Phase 1 schema (migrations 0001, 0002) | Written, **not yet run** |
| Phase 1 app code (landing, auth, dashboard, settings) | **Written, never built or run** |
| Visual redesign (cream/coffee glass UI, shell, animated cup) | Written, not viewed or built |
| Phase 2 slice 1 (migration 0003; rooms, chat, block, report) | Written, not run |
| Phase 2 completion (0005): friends, people and room search, friends-only online status, moderator desk, mutes, rate limit, age-band privacy | Written, not run |
| Roaming avatars: cute avatar set, walkable 2D cafe floor with live presence (0004), pulled forward from Phase 6 | Written, not run |
| Phase 3 private rooms (0006): invites, roles, chat, notes, presence, LiveKit voice/video | Written, not run |
| Integration pass 1 (Phases 1-3): nav, middleware, README, ALL_IN_ONE.sql, import check | Done; build never run |
| Phase 4 AI Agent Hub on OpenRouter (0007): 9 agents, chats, room AI, approved multi-agent tasks, usage limits | Written, not run |
| Phase 5 Workspace (0008): boards, docs + AI assist, live whiteboard, planner, files, consent-gated AI summaries | Written, not run |
| Phase 6 3D cafe (0009): React Three Fiber scene, shared presence, customisation, low-power mode, WebGL fallback | Written, not run |
| Phase 7 Entertainment (0010): quiz, chess, events, leaderboard, gifts, licensed-embed media, memory game | Written, not run |
| Phase 8 Billing and marketplace (0011): Stripe Checkout + webhook, plans, AI credits, themes, community submissions, server-enforced limits | Written, not run, needs Stripe keys |
| Phase 9 Administration (0012): admin dashboard, bans, audit log, analytics, AI usage, tests, integration pass | Written, not run |
| Final integration pass (static checks, see TESTING.md) | Done; runtime testing still to do |

**Planned:** show roaming avatars with usernames inside private rooms, workspaces and events too; 3D version in Phase 6.

**Tests performed:** none. **Next exact step:** run both migrations in Supabase, `npm install && npm run build`, fix any errors, sign up end to end, check mobile layout.
