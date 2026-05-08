export const DEFAULT_QUERY_SNIPPETS = [
  {
    id: 'update-product-buy-price',
    title: 'Update Product Buy Price',
    description: 'Change the -4 value to the desired amount before running.',
    sql: String.raw`SET SQL_SAFE_UPDATES = 0;

UPDATE products
SET pricebuy = GREATEST(0, pricebuy - 4)
WHERE pricebuy IS NOT NULL;

SET SQL_SAFE_UPDATES = 1;`,
  },
  {
    id: 'delete-old-ticket',
    title: 'Delete Old Ticket',
    description: 'Replace the ticket id first, then run both statements.',
    sql: String.raw`DELETE FROM ticketlines WHERE ticket = 'the_ticket_id_here';
DELETE FROM tickets WHERE id = 'the_ticket_id_here';`,
  },
  {
    id: 'delete-customer-and-related-data',
    title: 'Delete Customer And Related Data',
    description: 'Deletes ticket lines, tickets, and the customer record.',
    sql: String.raw`-- Replace with the actual customer ID
SET @customer_id = 'PUT ID HERE';

-- Delete all ticketlines linked to those tickets
DELETE tl
FROM ticketlines tl
JOIN tickets t ON t.id = tl.ticket
WHERE t.customer = @customer_id;

-- Delete all tickets linked to that customer
DELETE FROM tickets WHERE customer = @customer_id;

-- Finally, delete the customer
DELETE FROM customers WHERE id = @customer_id;`,
  },
  {
    id: 'delete-product-and-related-data',
    title: 'Delete Product And Related Data',
    description: 'Deletes product links, stock, ticket lines, recipes, and the product.',
    sql: String.raw`SET @pid := 'YOUR_PRODUCT_ID';

START TRANSACTION;

-- 1. Happy hour product links
DELETE FROM happy_hour_products WHERE PRODUCT = @pid;

-- 2. Bundles
DELETE FROM products_bundle WHERE product = @pid;
DELETE FROM products_bundle WHERE product_bundle = @pid;

-- 3. Combo product links
DELETE FROM products_com WHERE product = @pid;
DELETE FROM products_com WHERE product2 = @pid;

-- 4. Ingredients (no FK but related)
DELETE FROM products_ing WHERE product = @pid;
DELETE FROM products_ing WHERE product2 = @pid;

-- 5. Recipes
DELETE FROM recipe_ingredients WHERE product_id = @pid;
DELETE FROM recipe_products      WHERE product_id = @pid;

-- 6. Production batches
DELETE FROM production_batch_ingredients WHERE product_id = @pid;
DELETE FROM production_batch_products    WHERE product_id = @pid;

-- 7. Order diary
DELETE FROM orderdiary WHERE product = @pid;

-- 8. Stock records
DELETE FROM stockcurrent WHERE product = @pid;
DELETE FROM stockdiary   WHERE product = @pid;
DELETE FROM stocklevel   WHERE product = @pid;

-- 9. Ticket lines
DELETE FROM ticketlines  WHERE product = @pid;
DELETE FROM ticketlinesm WHERE pid     = @pid;

-- 10. Price levels / custom prices
DELETE FROM products_prices WHERE product = @pid;

-- 11. Category table
DELETE FROM products_cat WHERE product = @pid;

-- 12. SKU related
DELETE FROM product_sku_selection WHERE product_id = @pid;
DELETE FROM sku_products          WHERE product_id = @pid;

-- 13. FINALLY delete product itself
DELETE FROM products WHERE id = @pid;

COMMIT;`,
  },
  {
    id: 'reset-stock',
    title: 'Reset Stock',
    description: 'Clears stock diary, stock level, and stock current tables.',
    sql: String.raw`DELETE FROM stockdiary;
DELETE FROM stocklevel;
DELETE FROM stockcurrent;`,
  },
  {
    id: 'unable-to-save-ticket-products',
    title: 'Unable To Save Ticket',
    description: 'Inserts Free Line Entry, Service Charge, and Subscription products.',
    sql: String.raw`INSERT INTO products(id, reference, code, name, category, taxcat, isservice, display, printto)
VALUES ('xxx999_999xxx_x9x9x9', 'xxx999', 'xxx999', 'Free Line entry', '000', '001', 1, '<html><center>Free Line entry', '1');

INSERT INTO products(id, reference, code, name, category, taxcat, isservice, display, printto)
VALUES ('xxx998_998xxx_x8x8x8', 'xxx998', 'xxx998', 'Service Charge', '000', '001', 1, '<html><center>Service Charge', '1');

INSERT INTO products(id, reference, code, name, category, taxcat, isservice, isvprice, display, printto)
VALUES ('xxx111_111xxx_x1x1x1', '111111', '111111', 'Subscription', '000', '001', 1, 1, '<html><center>Subscription Fee', '1');`,
  },
  {
    id: 'insert-ingredients-category',
    title: 'Insert Ingredients Category',
    description: 'Adds the Ingredients category with id 001.',
    sql: String.raw`INSERT INTO categories(id, name, catshowname)
VALUES ('001', 'Ingredients', '0');`,
  },
  {
    id: 'display-solution-clear-display',
    title: 'Display Solution',
    description: 'Clears display values for up to 1000 products.',
    sql: String.raw`UPDATE products
SET display = ''
LIMIT 1000;`,
  },
  {
    id: 'reset-db',
    title: 'Reset DB',
    description: 'Clears sales, payments, receipts, stock, and closed cash data.',
    sql: String.raw`DELETE FROM ticketlines;
DELETE FROM taxlines;
DELETE FROM tickets;
DELETE FROM payments;
DELETE FROM receipts;
DELETE FROM sharedtickets;
DELETE FROM stockdiary;
DELETE FROM stocklevel;
DELETE FROM stockcurrent;
INSERT INTO ticketsnum (id) VALUES (1);
UPDATE ticketsnum SET id = 1;
DELETE FROM closedcash;`,
  },
  {
    id: 'change-product-printer-number',
    title: 'Change Product Printer Number',
    description: 'Sets every product printer number to 1.',
    sql: String.raw`UPDATE products
SET printto = 1;`,
  },
  {
    id: 'delete-user',
    title: 'Delete User',
    description: 'Replace PLACE_ID_HERE with the people.id value.',
    sql: String.raw`SET FOREIGN_KEY_CHECKS = 0;
COMMIT;

DELETE FROM people
WHERE id = 'PLACE_ID_HERE';

COMMIT;
SET FOREIGN_KEY_CHECKS = 1;`,
  },
  {
    id: 'insert-default-supplier',
    title: 'Insert Default Supplier',
    description: 'Adds a default supplier row.',
    sql: String.raw`INSERT INTO suppliers
VALUES ('0', 'Default Supplier', NULL, 'Default Supplier', 0, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, NULL, b'1', NULL, 0, NULL, 0, 1);`,
  },
  {
    id: 'reset-sales-and-stock',
    title: 'Reset Sales And Stock',
    description: 'Clears sales and stock data, including mobile ticket tables.',
    sql: String.raw`DELETE FROM ticketlines;
DELETE FROM taxlines;
DELETE FROM tickets;
DELETE FROM payments;
DELETE FROM receipts;
DELETE FROM sharedtickets;
DELETE FROM stockdiary;
DELETE FROM stocklevel;
DELETE FROM stockcurrent;
DELETE FROM ticketsm;
DELETE FROM ticketlinesm;
DELETE FROM ticketlines_stockdiary;
DELETE FROM ticketsnum_payment;
DELETE FROM ticketsnum_refund;
INSERT INTO ticketsnum (id) VALUES (1);
UPDATE ticketsnum SET id = 1;
DELETE FROM closedcash;`,
  },
  {
    id: 'update-ticket-number',
    title: 'Update Ticket Number',
    description: 'Change 464 to the desired next ticket number.',
    sql: String.raw`INSERT INTO ticketsnum (id) VALUES (464);
UPDATE ticketsnum SET id = 464;`,
  },
  {
    id: 'reset-sync-from-db',
    title: 'Reset Sync From DB',
    description: 'Sets sync to 0 across the main synced tables.',
    sql: String.raw`UPDATE categories SET sync = 0;
UPDATE closedcash SET sync = 0;
UPDATE contacts SET sync = 0;
UPDATE customers SET sync = 0;
UPDATE deleted SET sync = 0;
UPDATE lineremoved SET sync = 0;
UPDATE payments SET sync = 0;
UPDATE people SET sync = 0;
UPDATE places SET sync = 0;
UPDATE products SET sync = 0;
UPDATE receipts SET sync = 0;
UPDATE stockcurrent SET sync = 0;
UPDATE taxcategories SET sync = 0;
UPDATE taxes SET sync = 0;
UPDATE taxlines SET sync = 0;
UPDATE ticketlines SET sync = 0;
UPDATE tickets SET sync = 0;`,
  },
  {
    id: 'reset-sales',
    title: 'Reset Sales',
    description: 'Clears sales data and resets ticketsnum to 1.',
    sql: String.raw`DELETE FROM ticketlines;
DELETE FROM taxlines;
DELETE FROM tickets;
DELETE FROM payments;
DELETE FROM receipts;
DELETE FROM sharedtickets;
INSERT INTO ticketsnum (id) VALUES (1);
UPDATE ticketsnum SET id = 1;
DELETE FROM closedcash;`,
  },
  {
    id: 'set-sync-zero',
    title: 'Set Sync 0',
    description: 'Sets sync to 0 across the main synced tables.',
    sql: String.raw`UPDATE categories SET sync = 0;
UPDATE closedcash SET sync = 0;
UPDATE contacts SET sync = 0;
UPDATE customers SET sync = 0;
UPDATE deleted SET sync = 0;
UPDATE lineremoved SET sync = 0;
UPDATE payments SET sync = 0;
UPDATE people SET sync = 0;
UPDATE places SET sync = 0;
UPDATE products SET sync = 0;
UPDATE receipts SET sync = 0;
UPDATE stockcurrent SET sync = 0;
UPDATE taxcategories SET sync = 0;
UPDATE taxes SET sync = 0;
UPDATE taxlines SET sync = 0;
UPDATE ticketlines SET sync = 0;
UPDATE tickets SET sync = 0;`,
  },
  {
    id: 'set-sync-one',
    title: 'Set Sync 1',
    description: 'Sets sync to 1 across the main synced tables.',
    sql: String.raw`UPDATE categories SET sync = 1;
UPDATE closedcash SET sync = 1;
UPDATE contacts SET sync = 1;
UPDATE customers SET sync = 1;
UPDATE deleted SET sync = 1;
UPDATE lineremoved SET sync = 1;
UPDATE payments SET sync = 1;
UPDATE people SET sync = 1;
UPDATE places SET sync = 1;
UPDATE products SET sync = 1;
UPDATE receipts SET sync = 1;
UPDATE stockcurrent SET sync = 1;
UPDATE taxcategories SET sync = 1;
UPDATE taxes SET sync = 1;
UPDATE taxlines SET sync = 1;
UPDATE ticketlines SET sync = 1;
UPDATE tickets SET sync = 1;`,
  },
  {
    id: 'display-fix-after-excel-import',
    title: 'Display Fix After Excel Import',
    description: 'Copies product name into display when display is empty.',
    sql: String.raw`UPDATE products
SET display = name
WHERE display IS NULL OR display = '';`,
  },
  {
    id: 'ceil-sell-price',
    title: 'Ceil Sell Price',
    description: 'Rounds pricesell up to the nearest 1000.',
    sql: String.raw`UPDATE products
SET pricesell = CEILING(pricesell / 1000) * 1000;`,
  },
  {
    id: 'insert-tables',
    title: 'Insert Tables',
    description: 'Adds tables 25 through 60 on floor 0. Change floor or dimensions if needed.',
    sql: String.raw`INSERT INTO places
(id, name, seats, x, y, floor, tablemoved, width, height, guests, ready, sync)
VALUES
(UUID(), 'Table 25', '1', 100, 570, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 26', '1', 250, 570, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 27', '1', 400, 570, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 28', '1', 550, 570, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 29', '1', 700, 570, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 30', '1', 850, 570, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 31', '1', 100, 700, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 32', '1', 250, 700, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 33', '1', 400, 700, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 34', '1', 550, 700, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 35', '1', 700, 700, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 36', '1', 850, 700, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 37', '1', 100, 830, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 38', '1', 250, 830, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 39', '1', 400, 830, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 40', '1', 550, 830, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 41', '1', 700, 830, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 42', '1', 850, 830, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 43', '1', 100, 960, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 44', '1', 250, 960, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 45', '1', 400, 960, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 46', '1', 550, 960, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 47', '1', 700, 960, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 48', '1', 850, 960, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 49', '1', 100, 1090, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 50', '1', 250, 1090, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 51', '1', 400, 1090, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 52', '1', 550, 1090, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 53', '1', 700, 1090, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 54', '1', 850, 1090, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 55', '1', 100, 1220, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 56', '1', 250, 1220, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 57', '1', 400, 1220, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 58', '1', 550, 1220, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 59', '1', 700, 1220, '0', 0, 90, 70, 0, 0, b'0'),
(UUID(), 'Table 60', '1', 850, 1220, '0', 0, 90, 70, 0, 0, b'0');`,
  },
  {
    id: 'update-webprice-from-sell-price',
    title: 'Update Web Price From Sell Price',
    description: 'Copies pricesell into webprice.',
    sql: String.raw`UPDATE products
SET webprice = pricesell;`,
  },
  {
    id: 'add-telegram-status-to-receipt',
    title: 'Add Telegram Status To Receipt',
    description: 'Adds telegramstatus to receipts after SYNC.',
    sql: String.raw`ALTER TABLE receipts
ADD COLUMN telegramstatus INT NOT NULL DEFAULT 0
AFTER SYNC;`,
  },
  {
    id: 'remove-ampersand-from-product-names',
    title: 'Remove Ampersand From Product Names',
    description: 'Removes & from product names.',
    sql: String.raw`UPDATE products
SET name = REPLACE(name, '&', '')
WHERE name LIKE '%&%';`,
  },
  {
    id: 'round-lbp-sell-price-down',
    title: 'Round LBP Sell Price Down',
    description: 'Rounds sellprice down to the nearest 1000.',
    sql: String.raw`UPDATE hamster.products
SET sellprice = FLOOR(sellprice / 1000) * 1000;`,
  },
  {
    id: 'sort-order-same-as-reference',
    title: 'Sort Order Same As Reference',
    description: 'Copies numeric references into sort_order.',
    sql: String.raw`UPDATE products
SET sort_order = reference
WHERE reference REGEXP '^[0-9]+$';`,
  },
  {
    id: 'update-images-system-to-dashboard',
    title: 'Update Images From System To Dashboard',
    description: 'Copies image into imageweb.',
    sql: String.raw`UPDATE products
SET imageweb = image;`,
  },
  {
    id: 'show-items-in-adjust-inventory',
    title: 'Show All Items In Adjust Inventory',
    description: 'Adds missing stockcurrent rows with zero units.',
    sql: String.raw`INSERT INTO stockcurrent (
    location,
    product,
    attributesetinstance_id,
    units
)
SELECT
    '0',
    p.id,
    NULL,
    0
FROM products p
WHERE NOT EXISTS (
    SELECT 1
    FROM stockcurrent s
    WHERE s.product = p.id
);`,
  },
  {
    id: 'products-with-no-expiry-dates',
    title: 'Products With No Expiry Dates',
    description: 'Lists products in stockdiary that have no expiry dates.',
    sql: String.raw`SELECT
    p.id,
    p.name
FROM products p
JOIN stockdiary sd
    ON sd.product = p.id
GROUP BY p.id, p.name
HAVING COUNT(sd.expire_date) = 0;`,
  },
  {
    id: 'flush-privileges-net1',
    title: 'Flush Privileges Net1',
    description: 'Removes ONLY_FULL_GROUP_BY and creates the net1 user.',
    sql: String.raw`SET GLOBAL sql_mode = (SELECT REPLACE(@@sql_mode, 'ONLY_FULL_GROUP_BY', ''));

CREATE USER 'net1'@'%.%.%.%' IDENTIFIED BY 'net1';
GRANT ALL PRIVILEGES ON *.* TO 'net1'@'%.%.%.%';
FLUSH PRIVILEGES;`,
  },
  {
    id: 'export-products-excel-format',
    title: 'Export Products Like Excel Sheet',
    description: 'Exports products with category, supplier, web price, and quantity. Includes ingredients first, then excludes category 001.',
    sql: String.raw`-- With Ingredients
SELECT
    p.reference AS 'Reference',
    p.code AS 'Barcode',
    p.name AS 'Name',
    c.name AS 'Category',
    p.pricesell AS 'Sell Price',
    p.pricebuy AS 'Buy Price',
    s.name AS 'Supplier',
    0 AS 'Tax',
    p.pricesell AS 'Web Price',
    IFNULL(sc.units, 0) AS 'Quantity'
FROM products p
LEFT JOIN categories c ON p.category = c.id
LEFT JOIN suppliers s ON p.supplier = s.id
LEFT JOIN stockcurrent sc ON sc.product = p.id
ORDER BY c.name, p.name;

-- Without Ingredients
SELECT
    p.reference AS 'Reference',
    p.code AS 'Barcode',
    p.name AS 'Name',
    c.name AS 'Category',
    p.pricesell AS 'Sell Price',
    p.pricebuy AS 'Buy Price',
    s.name AS 'Supplier',
    0 AS 'Tax',
    p.pricesell AS 'Web Price',
    IFNULL(sc.units, 0) AS 'Quantity'
FROM products p
LEFT JOIN categories c ON p.category = c.id
LEFT JOIN suppliers s ON p.supplier = s.id
LEFT JOIN stockcurrent sc ON sc.product = p.id
WHERE p.category <> '001'
ORDER BY c.name, p.name;`,
  },
  {
    id: 'force-import-stock-qty-from-excel',
    title: 'Force Import Stock Quantity From Excel',
    description: 'Create stock_import, import barcode and qty, then update stockcurrent.',
    sql: String.raw`-- Step 1: create a new table
CREATE TABLE stock_import (
    barcode VARCHAR(100),
    qty DOUBLE
);

-- Step 2: import your CSV or Excel file into stock_import
-- Map columns:
-- barcode -> barcode
-- qty -> qty

-- Step 3: update stockcurrent
UPDATE stockcurrent sc
JOIN products p ON p.id = sc.product
JOIN stock_import i ON i.barcode = p.code
SET sc.units = i.qty;

-- Delete the stock_import table when done.`,
  },
  {
    id: 'merge-two-databases-products-stock',
    title: 'Merge Two Databases For Products And Stock',
    description: 'Imports products, categories, suppliers, and stock. Change database names before running.',
    sql: String.raw`-- Video reference: https://youtu.be/ixt-BYxzr-k

-- Query 1: create the import table
CREATE TABLE product_import (
    reference VARCHAR(255),
    barcode VARCHAR(255),
    name VARCHAR(255),
    category VARCHAR(255),
    sell_price DOUBLE,
    buy_price DOUBLE,
    supplier VARCHAR(255),
    tax VARCHAR(255),
    web_price DOUBLE,
    qty DOUBLE
);

-- Query 2: insert categories
INSERT IGNORE INTO hamster.categories (id, name)
SELECT UUID(), pi.category
FROM product_import pi
WHERE pi.category IS NOT NULL
AND pi.category <> '';

-- Query 3: insert suppliers
INSERT IGNORE INTO hamster.suppliers (id, searchkey, name)
SELECT UUID(), pi.supplier, pi.supplier
FROM product_import pi
WHERE pi.supplier IS NOT NULL
AND pi.supplier <> '';

-- Query 4: insert products
INSERT INTO hamster.products
(id, reference, code, name, pricebuy, pricesell, category, taxcat, supplier, webprice)
SELECT
    UUID(),
    pi.reference,
    pi.barcode,
    pi.name,
    pi.buy_price,
    pi.sell_price,
    c.id,
    '000',
    s.id,
    pi.sell_price
FROM product_import pi
LEFT JOIN hamster.products p_code
    ON p_code.code = pi.barcode
LEFT JOIN hamster.products p_ref
    ON p_ref.reference = pi.reference
LEFT JOIN hamster.categories c
    ON c.name = pi.category
LEFT JOIN hamster.suppliers s
    ON s.name = pi.supplier
WHERE p_code.id IS NULL
  AND p_ref.id IS NULL
  AND pi.barcode IS NOT NULL
  AND pi.barcode <> ''
  AND pi.reference IS NOT NULL
  AND pi.reference <> ''
  AND c.id IS NOT NULL;

-- Query 5: add stock
INSERT INTO zainab.stockcurrent (location, product, attributesetinstance_id, units)
SELECT
    '0',
    p.id,
    NULL,
    IFNULL(pi.qty, 0)
FROM zainab.product_import pi
JOIN zainab.products p
    ON p.code = pi.barcode
LEFT JOIN zainab.stockcurrent sc
    ON sc.product = p.id
   AND sc.location = '0'
   AND sc.attributesetinstance_id IS NULL
WHERE sc.product IS NULL;`,
  },
  {
    id: 'increase-sales-by-supplier-percentage',
    title: 'Increase Sales By Supplier Percentage',
    description: 'Sets sell and web prices to pricebuy * 1.2 for selected suppliers.',
    sql: String.raw`UPDATE products p
INNER JOIN suppliers s ON p.supplier = s.id
SET
    p.pricesell = p.pricebuy * 1.2,
    p.webprice = p.pricebuy * 1.2
WHERE s.name IN (
    'henkel',
    'Dimex',
    'Nervana',
    'Box for less',
    'Ghandour',
    'شركة سليم موفق',
    'yasir + موفق',
    'plein Soleil',
    'Taj'
);`,
  },
  {
    id: 'flush-privileges-net',
    title: 'Flush Privileges Net',
    description: 'Removes ONLY_FULL_GROUP_BY and creates the net user.',
    sql: String.raw`SET GLOBAL sql_mode = (SELECT REPLACE(@@sql_mode, 'ONLY_FULL_GROUP_BY', ''));

CREATE USER 'net'@'%.%.%.%' IDENTIFIED BY 'net';
GRANT ALL PRIVILEGES ON *.* TO 'net'@'%.%.%.%';
FLUSH PRIVILEGES;`,
  },
  {
    id: 'replace-ampersand-in-payment-notes',
    title: 'Replace Ampersand In Payment Notes',
    description: 'Replaces & with and in payment notes.',
    sql: String.raw`UPDATE payments
SET notes = REPLACE(notes, '&', 'and');`,
  },
  {
    id: 'delete-extra-3505-cart-tables',
    title: 'Delete Extra 35.0.5 Cart Tables',
    description: 'Use when downgrading from 35.0.5.',
    sql: String.raw`DROP TABLE IF EXISTS cart_payments;
DROP TABLE IF EXISTS cart_properties;
DROP TABLE IF EXISTS cartlines;

ALTER TABLE sharedtickets DROP FOREIGN KEY fk_sharedtickets_cart;

DROP TABLE IF EXISTS cart;`,
  },
  {
    id: 'downgrade-3505-sharedtickets-columns',
    title: 'Downgrade 35.0.5 Sharedtickets Columns',
    description: 'Run these separately when downgrading from 35.0.5.',
    sql: String.raw`ALTER TABLE sharedtickets DROP COLUMN cart_id;

ALTER TABLE sharedtickets DROP COLUMN KITCHEN_STATUS;

ALTER TABLE sharedtickets DROP COLUMN tablename;

ALTER TABLE sharedtickets ADD COLUMN content BLOB NULL AFTER name;`,
  },
  {
    id: 'find-prepay-payments-by-receipt',
    title: 'Find Prepay Payments By Receipt',
    description: 'Replace receipt ids before running.',
    sql: String.raw`-- SELECT * FROM tickets WHERE customer = 'CUSTOMERID';

SELECT *
FROM payments
WHERE receipt IN (
    'RECEIPTID',
    'RECEIPTID',
    'RECEIPTID',
    'RECEIPTID',
    'RECEIPTID',
    'RECEIPTID',
    'RECEIPTID'
);`,
  },
  {
    id: 'stock-qty-value-at-point-in-time',
    title: 'Stock Quantity And Value At Point In Time',
    description: 'Change the date and optionally filter by product.',
    sql: String.raw`-- Quantity only:
-- SELECT
--     p.code,
--     p.name,
--     sd.location,
--     SUM(sd.units) AS stock_at_time
-- FROM stockdiary sd
-- JOIN products p ON sd.product = p.id
-- WHERE sd.datenew <= '2026-03-01 12:00:00'
-- GROUP BY sd.product, sd.location, p.code, p.name
-- HAVING stock_at_time <> 0
-- ORDER BY p.name;

-- With value:
SELECT
    p.code,
    p.name,
    SUM(sd.units) AS qty,
    p.pricebuy,
    SUM(sd.units) * p.pricebuy AS value
FROM stockdiary sd
JOIN products p ON sd.product = p.id
WHERE sd.datenew <= '2026-05-03 12:00:00'
GROUP BY sd.product, p.code, p.name, p.pricebuy;`,
  },
  {
    id: 'import-supplier-to-db',
    title: 'Import Supplier To DB',
    description: 'Create supplier_import with name and phone, then insert suppliers.',
    sql: String.raw`-- Create an Excel sheet with columns:
-- Name | Phone number

-- Create supplier_import, then import the Excel file into it.
CREATE TABLE supplier_import (
  name VARCHAR(255),
  phone VARCHAR(255)
);

-- Copy columns into suppliers.
INSERT INTO suppliers (
  id,
  searchkey,
  name,
  visible,
  maxdebt,
  curdebt,
  cp,
  cpunit
)
SELECT
  UUID(),
  phone,
  name,
  1,
  0,
  0,
  0,
  1
FROM supplier_import
WHERE name IS NOT NULL
  AND name <> '';

-- Check duplicate phone numbers.
SELECT phone, COUNT(*)
FROM supplier_import
GROUP BY phone
HAVING COUNT(*) > 1;`,
  },
];
