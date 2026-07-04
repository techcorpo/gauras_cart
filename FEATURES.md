# Gauras Mart — Feature List by Stakeholder

## Platform Overview
Gauras Mart is a B2B2C agricultural-inputs marketplace.
Flow: **Manufacturer → Distributor → Farmer** (plus **Admin** platform management).

## Core Platform Features
- **PWA** — installable web app with service worker and offline support.
- **Multi-language** — English, Hindi, Marathi, Gujarati.
- **Runtime color theme** — brand color picker with presets + custom color.
- **6-month sessions** — JWT with 180-day TTL.
- **Auth** — phone + password (farmers use a 4-digit PIN).
- **Society exclusivity** — exclusive manufacturers can lock distributors to their society.
- **Commission engine** — platform commission captured when parties mark payments received.
- **Consignment / Bilty** — manufacturers ship multiple POs together; distributors see only their items.

---

## Admin
- Dashboard with pending / active / suspended user counts.
- Approve, reject, suspend, re-activate users.
- Manage Manufacturers, Distributors, Farmers lists with district/block filters.
- Set commission per organization: **% of order value** OR **fixed per order**.
- Toggle **direct farmer-to-manufacturer buying** per farmer.
- Product catalog: approve, reject, edit canonical products.
- Earnings report: date range + Both / Merchant / Distributor filters.
- Geography CRUD: create/edit/delete **States → Districts → Blocks**.
- **Retest** helper: view full test flow and clear transaction data with one click.

---

## Manufacturer
- Dashboard with distributor POs and receivables.
- **Products**: add/edit products with SKU, category, unit, base price, minimum order quantity.
- View incoming **Distributor Purchase Orders (POs)**.
- Confirm / ship / deliver / cancel POs.
- **Ship** POs by creating a **consignment (bilty)**; can include multiple POs.
- Mark payments received with method/details (cash, UPI, cheque, NEFT, RTGS, bank deposit).
- Edit PO item quantities; totals recalc automatically.
- Settings: society code, exclusivity, production capacity, delivery territory (blocks).

---

## Distributor
- Dashboard with farmer orders and purchase orders.
- **Partner manufacturers**: choose which manufacturers to buy from.
- **Service territory**: select which blocks to serve.
- **Pricing**: set your own selling price and per-product minimum qty for farmers.
- View **incoming farmer orders**.
- Edit farmer order-item quantities (before aggregation).
- Mark farmer payments received with transaction details.
- **Aggregate** selected farmer order items into a single PO to a manufacturer.
- View my **Purchase Orders** and track status.
- View **Consignments / Bilty** — only the distributor's own items are shown.

---

## Farmer
- **Shop** by district; filter by category, seller, sort by price/name.
- **Direct manufacturer buying** visible when admin allows it; products tagged "Direct from Manufacturer" vs "via Distributor".
- Add to cart; badge updates without opening the drawer.
- Cart drawer opens from cart icon; adjust qty with +/-, continue shopping, or place order.
- Multi-seller cart splits into one order per seller at checkout.
- Track **My Orders** with status pipeline (placed → confirmed → shipped → delivered).
- Settings: update profile, email, address, block/district.

---

## Security & Business Rules
- Hard-delete of geography only allowed when no references exist.
- Minimum order quantity enforced at manufacturer (PO total) and distributor (per farmer line) levels.
- Society-exclusivity enforced across shop, catalog, partner links, and PO aggregation.
- Commission is idempotent per organization + order.
- Payments are manually marked received; transaction details stored in the `payments` table.
