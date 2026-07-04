# Gauras Mart — Chat Phase A drop-in (v2 — includes bug fix)

## What changed vs v1
Bug fix for a polling echo-loop caused by timestamp precision mismatch.
Postgres stores created_at at microsecond precision; JSON round-trips
at millisecond precision. The strict `>` comparison caused the just-sent
message to be re-delivered on every 6s poll, looping forever.

Fix applied in TWO files:
- app/api/chat/threads/[id]/messages/route.js
  → SQL now uses `date_trunc('milliseconds', created_at) > $2::timestamptz`
- components/ChatDrawer.jsx
  → client also dedupes appended messages by id (belt-and-suspenders)

## Install
1) Run the SQL in Supabase:
   Open chat-2026.sql and run it (safe to re-run).
2) Unzip on top of your gauras-next/ project, overwrite when asked.
3) npm run dev — no new npm packages required.

## Files list — same as v1; two files (marked *) have the bug fix
NEW:
  db/chat-2026.sql
  lib/chat.js
  app/api/chat/open/route.js
  app/api/chat/threads/route.js
* app/api/chat/threads/[id]/messages/route.js
  app/api/chat/threads/[id]/read/route.js
  app/api/chat/unread-count/route.js
  app/chat/page.js
  components/ChatProvider.jsx
* components/ChatDrawer.jsx
  components/ChatIcon.jsx
  components/ChatInboxBadge.jsx

MODIFIED (overwrite):
  components/Providers.jsx
  components/FodderShell.jsx
  lib/i18n.js
  app/api/orders/manufacturer/incoming/route.js
  app/api/orders/distributor/pos/route.js
  app/api/orders/farmer/mine/route.js
  app/manufacturer/orders/page.js
  app/distributor/orders/page.js
  app/farmer/dashboard/page.js
