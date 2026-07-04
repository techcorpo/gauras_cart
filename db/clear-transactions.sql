-- ============================================================
-- Gauras Mart — Clear transaction data only (keeps masters)
-- Run in Supabase SQL editor when you want a fresh test run.
-- Masters kept: users, organizations, states, districts, blocks,
-- products, product_catalog, distributor_pricing, distributor_blocks,
-- manufacturer_blocks, manufacturer_capacity, distributor_manufacturer,
-- commission_terms, societies.
-- ============================================================

-- Delete in dependency order (child → parent)
DELETE FROM commission_ledger;
DELETE FROM payments;
DELETE FROM order_item_allocations;
DELETE FROM order_items;
DELETE FROM consignment_orders;
DELETE FROM consignments;
DELETE FROM orders;
DELETE FROM refresh_tokens;

-- Optional: reset commission terms if you want to clear admin-set commissions too.
-- DELETE FROM commission_terms;

-- Optional: reset distributor pricing if you want to clear distributor-set prices.
-- DELETE FROM distributor_pricing;
