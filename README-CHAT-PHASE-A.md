# Gauras Mart — Chat Phase A drop-in (v4)

## What's new in v4 (this drop)
Farmer dashboard "My Shipments" section now shows only ONE order card at a time.
- Default = the most recent order (labelled "Latest").
- Older orders live in a dropdown at the top of the card. Selecting one
  swaps the visible order card. Dropdown only appears if there are >= 2 orders.

Files changed for this update:
  app/farmer/dashboard/page.js   (single-order view + dropdown)
  lib/i18n.js                    (2 new keys: "Show order:", "Latest")

## What's carried over from v3
- Top-navbar Messages icon opens a right-side inbox drawer (not a page)
- Bug fix for polling echo-loop (microsecond precision)
- All chat icons on order rows
- SQL migration db/chat-2026.sql

## Install
1) Run chat-2026.sql in Supabase (safe to re-run; unchanged from earlier versions).
2) Unzip on top of gauras-next/ and overwrite.
3) npm run dev — no new npm packages needed.

## Full file list

NEW FILES (create):
  db/chat-2026.sql
  lib/chat.js
  app/api/chat/open/route.js
  app/api/chat/threads/route.js
  app/api/chat/threads/[id]/messages/route.js
  app/api/chat/threads/[id]/read/route.js
  app/api/chat/unread-count/route.js
  app/chat/page.js
  components/ChatProvider.jsx
  components/ChatDrawer.jsx
  components/ChatIcon.jsx
  components/ChatInboxBadge.jsx
  components/ChatInboxDrawer.jsx

MODIFIED (overwrite):
  components/Providers.jsx
  components/FodderShell.jsx
  lib/i18n.js
  app/api/orders/manufacturer/incoming/route.js
  app/api/orders/distributor/pos/route.js
  app/api/orders/farmer/mine/route.js
  app/manufacturer/orders/page.js
  app/distributor/orders/page.js
  app/farmer/dashboard/page.js   <-- CHANGED in v4
