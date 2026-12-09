-- =============================================================================
-- ANF TECH Online Bookstore – seed & sample data (MySQL edition)
-- Run after schema.sql.
-- PART A = reference data needed in every environment
--          (Flyway: V2__reference_data.sql)
-- PART B = SAMPLE data for local development/testing only – NOT real products
--          (loaded only with the 'dev' profile, e.g. db/dev-data/)
-- No admin account is inserted here: the first SUPER_ADMIN is created at
-- application start-up from environment variables (ANF_ADMIN_EMAIL /
-- ANF_ADMIN_PASSWORD) so no password hash is ever committed to Git.
-- Requires MySQL 8.0.19+ (recursive CTEs, CHECK constraints); target 9.7 LTS.
-- =============================================================================

SET NAMES utf8mb4;

-- =============================== PART A ======================================
INSERT INTO roles (code, name, description) VALUES
  ('CUSTOMER',    'Customer',    'Registered website customer'),
  ('STAFF',       'Staff',       'Manages catalogue, products, inventory and orders'),
  ('SUPER_ADMIN', 'Super Admin', 'Full access including admin users and website settings');

INSERT INTO languages (name, native_name, slug, display_order) VALUES
  ('Tamil Medium',   'தமிழ் மொழிமூலம்',   'tamil',   1),
  ('Sinhala Medium', 'සිංහල මාධ්‍ය',      'sinhala', 2),
  ('English Medium', 'English Medium',   'english', 3);

-- Grade 01 … Grade 13
INSERT INTO grades (name, slug, display_order)
WITH RECURSIVE seq (n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 13
)
SELECT CONCAT('Grade ', LPAD(n, 2, '0')), CONCAT('grade-', LPAD(n, 2, '0')), n
FROM seq;

INSERT INTO terms (name, slug, display_order) VALUES
  ('1st Term', 'term-1', 1),
  ('2nd Term', 'term-2', 2),
  ('3rd Term', 'term-3', 3);

INSERT INTO product_types (code, name, slug, category, display_order) VALUES
  ('BOOK',           'Book',           'book',           'BOOK',  1),
  ('WORKBOOK',       'Workbook',       'workbook',       'BOOK',  2),
  ('MODEL_PAPER',    'Model Paper',    'model-paper',    'PAPER', 3),
  ('PAST_PAPER',     'Past Paper',     'past-paper',     'PAPER', 4),
  ('REVISION_PAPER', 'Revision Paper', 'revision-paper', 'PAPER', 5),
  ('OTHER',          'Other Material', 'other',          'OTHER', 6);

-- Placeholders only – the owner fills these in from Admin › Settings.
INSERT INTO website_settings (setting_key, setting_value, value_type, group_name, is_public) VALUES
  ('business.name',                        'ANF TECH', 'TEXT',      'BUSINESS', TRUE),
  ('business.tagline',                     NULL,       'TEXT',      'BUSINESS', TRUE),
  ('contact.whatsapp_number',              '94773664619',     'PHONE',     'WHATSAPP', TRUE),
  ('contact.phone',                        '+94 77 366 4619', 'PHONE',     'BUSINESS', TRUE),
  ('contact.email',                        NULL,       'EMAIL',     'BUSINESS', TRUE),
  ('contact.address',                      NULL,       'LONG_TEXT', 'BUSINESS', TRUE),
  ('contact.map_embed_url',                NULL,       'URL',       'BUSINESS', TRUE),
  ('social.facebook',                      NULL,       'URL',       'SOCIAL',   TRUE),
  ('social.instagram',                     NULL,       'URL',       'SOCIAL',   TRUE),
  ('social.tiktok',                        NULL,       'URL',       'SOCIAL',   TRUE),
  ('social.youtube',                       NULL,       'URL',       'SOCIAL',   TRUE),
  ('home.hero_title',                      NULL,       'TEXT',      'HOMEPAGE', TRUE),
  ('home.hero_subtitle',                   NULL,       'LONG_TEXT', 'HOMEPAGE', TRUE),
  ('home.hero_image',                      NULL,       'IMAGE',     'HOMEPAGE', TRUE),
  ('home.hero_button_text',                'Browse Books', 'TEXT',  'HOMEPAGE', TRUE),
  ('about.content',                        NULL,       'LONG_TEXT', 'ABOUT',    TRUE),
  ('seo.meta_description',                 NULL,       'LONG_TEXT', 'SEO',      TRUE),
  ('order.whatsapp_footer_note',           'Delivery charges and payment will be confirmed via WhatsApp.', 'LONG_TEXT', 'WHATSAPP', TRUE),
  ('inventory.default_low_stock_threshold','5',        'NUMBER',    'INVENTORY', FALSE);

-- =============================== PART B (SAMPLE) =============================
INSERT INTO subjects (name, slug, is_popular, display_order) VALUES
  ('Mathematics', 'mathematics', TRUE,  1),
  ('Science',     'science',     TRUE,  2),
  ('English',     'english',     TRUE,  3),
  ('Tamil',       'tamil',       FALSE, 4),
  ('Sinhala',     'sinhala',     FALSE, 5),
  ('History',     'history',     FALSE, 6);

-- Mathematics, Science, English, History for Grades 10 & 11 in every medium
INSERT INTO subject_offerings (language_id, grade_id, subject_id, display_order)
SELECT l.id, g.id, s.id, s.display_order
FROM languages l
CROSS JOIN grades g
CROSS JOIN subjects s
WHERE g.slug IN ('grade-10', 'grade-11')
  AND s.slug IN ('mathematics', 'science', 'english', 'history');

-- First-language subject per medium
INSERT INTO subject_offerings (language_id, grade_id, subject_id, display_order)
SELECT l.id, g.id, s.id, s.display_order
FROM languages l
JOIN subjects s ON (l.slug = 'tamil' AND s.slug = 'tamil') OR (l.slug = 'sinhala' AND s.slug = 'sinhala')
CROSS JOIN grades g
WHERE g.slug IN ('grade-10', 'grade-11');

-- Optional local-script names
UPDATE subject_offerings so
JOIN languages l ON l.id = so.language_id
JOIN subjects s  ON s.id = so.subject_id
SET so.local_name = 'கணிதம்'
WHERE l.slug = 'tamil' AND s.slug = 'mathematics';

UPDATE subject_offerings so
JOIN languages l ON l.id = so.language_id
JOIN subjects s  ON s.id = so.subject_id
SET so.local_name = 'ගණිතය'
WHERE l.slug = 'sinhala' AND s.slug = 'mathematics';

-- Units 1–3 for every Grade 10 Mathematics/Science offering in the 1st Term
INSERT INTO units (subject_offering_id, term_id, unit_number, title, display_order)
WITH RECURSIVE seq (n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 3
)
SELECT so.id, t.id, seq.n, CONCAT('Unit ', LPAD(seq.n, 2, '0')), seq.n
FROM subject_offerings so
JOIN grades g   ON g.id = so.grade_id AND g.slug = 'grade-10'
JOIN subjects s ON s.id = so.subject_id AND s.slug IN ('mathematics', 'science')
JOIN terms t    ON t.slug = 'term-1'
CROSS JOIN seq;

-- Sample products (names/prices are illustrative only)
INSERT INTO products (product_type_id, subject_offering_id, term_id, unit_id, name, slug,
                      author, publisher, short_description, description,
                      price, stock_quantity, is_featured)
SELECT pt.id, so.id, t.id, u.id, v.name, v.slug, v.author, v.publisher,
       v.short_desc, v.short_desc, v.price, v.stock, v.featured
FROM (
  SELECT 'MODEL_PAPER' AS type_code, 'tamil' AS lang, 'grade-10' AS grade, 'mathematics' AS subject,
         'term-1' AS term, 1 AS unit_no,
         'Grade 10 Mathematics – Unit 01 Practice Papers (Tamil Medium)' AS name,
         'g10-maths-t1-u01-practice-papers-tamil' AS slug,
         'Sample Author' AS author, 'Sample Publisher' AS publisher,
         'Sample unit practice papers.' AS short_desc, 350.00 AS price, 40 AS stock, TRUE AS featured
  UNION ALL SELECT 'MODEL_PAPER', 'tamil', 'grade-10', 'mathematics', 'term-1', 2,
         'Grade 10 Mathematics – Unit 02 Practice Papers (Tamil Medium)', 'g10-maths-t1-u02-practice-papers-tamil',
         'Sample Author', 'Sample Publisher', 'Sample unit practice papers.', 350.00, 3, FALSE
  UNION ALL SELECT 'REVISION_PAPER', 'tamil', 'grade-10', 'mathematics', 'term-1', NULL,
         'Grade 10 Mathematics – 1st Term Revision Pack (Tamil Medium)', 'g10-maths-t1-revision-pack-tamil',
         NULL, 'Sample Publisher', 'Sample term revision pack.', 600.00, 25, TRUE
  UNION ALL SELECT 'BOOK', 'tamil', 'grade-10', 'science', 'term-1', 1,
         'Grade 10 Science – Unit 01 Study Guide (Tamil Medium)', 'g10-science-t1-u01-study-guide-tamil',
         'Sample Author', 'Sample Publisher', 'Sample study guide.', 850.00, 12, FALSE
  UNION ALL SELECT 'PAST_PAPER', 'tamil', 'grade-11', 'mathematics', NULL, NULL,
         'G.C.E. O/L Mathematics Past Papers Collection (Tamil Medium)', 'ol-maths-past-papers-tamil',
         NULL, 'Sample Publisher', 'Sample past-paper collection (all terms).', 950.00, 0, FALSE
  UNION ALL SELECT 'MODEL_PAPER', 'sinhala', 'grade-10', 'mathematics', 'term-1', 1,
         'Grade 10 Mathematics – Unit 01 Practice Papers (Sinhala Medium)', 'g10-maths-t1-u01-practice-papers-sinhala',
         'Sample Author', 'Sample Publisher', 'Sample unit practice papers.', 350.00, 30, FALSE
  UNION ALL SELECT 'BOOK', 'english', 'grade-10', 'science', 'term-1', NULL,
         'Grade 10 Science – 1st Term Workbook (English Medium)', 'g10-science-t1-workbook-english',
         'Sample Author', 'Sample Publisher', 'Sample workbook.', 700.00, 18, TRUE
) AS v
JOIN product_types pt     ON pt.code = v.type_code
JOIN languages l          ON l.slug = v.lang
JOIN grades g             ON g.slug = v.grade
JOIN subjects s           ON s.slug = v.subject
JOIN subject_offerings so ON so.language_id = l.id AND so.grade_id = g.id AND so.subject_id = s.id
LEFT JOIN terms t         ON t.slug = v.term
LEFT JOIN units u         ON u.subject_offering_id = so.id AND u.term_id = t.id AND u.unit_number = v.unit_no;

INSERT INTO inventory_transactions (product_id, transaction_type, quantity_change, quantity_after, note)
SELECT id, 'INITIAL_STOCK', stock_quantity, stock_quantity, 'Sample data'
FROM products
WHERE stock_quantity > 0;

-- One sample guest order (PENDING)
INSERT INTO orders (order_number, customer_name, customer_phone, address_line1, city, district, status, total_amount)
VALUES ('ANF-2026-000001', 'Sample Customer', '+94770000000', 'No. 1, Sample Road', 'Colombo', 'Colombo', 'PENDING', 0);

UPDATE number_sequences SET seq_value = 1 WHERE name = 'ORDER_NUMBER';

INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
SELECT o.id, p.id, p.name, p.price, 2
FROM orders o
JOIN products p ON p.slug IN ('g10-maths-t1-u01-practice-papers-tamil', 'g10-maths-t1-revision-pack-tamil')
WHERE o.order_number = 'ANF-2026-000001';

UPDATE orders o
SET o.total_amount = (SELECT COALESCE(SUM(oi.line_total), 0) FROM order_items oi WHERE oi.order_id = o.id)
WHERE o.order_number = 'ANF-2026-000001';

INSERT INTO order_status_history (order_id, from_status, to_status, note)
SELECT id, NULL, 'PENDING', 'Order placed on website' FROM orders WHERE order_number = 'ANF-2026-000001';
