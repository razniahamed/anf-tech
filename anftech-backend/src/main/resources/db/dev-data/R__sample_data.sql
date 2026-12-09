-- =============================================================================
-- ANF TECH – SAMPLE data for local development only (Part B of database/sample-data.sql)
-- Loaded only with the 'dev' profile. Written to be idempotent (INSERT IGNORE /
-- NOT EXISTS) because Flyway re-runs repeatable migrations when they change.
-- Names and prices are illustrative only – NOT real products.
-- =============================================================================
SET NAMES utf8mb4;

INSERT IGNORE INTO subjects (name, slug, is_popular, display_order) VALUES
  ('Mathematics', 'mathematics', TRUE,  1),
  ('Science',     'science',     TRUE,  2),
  ('English',     'english',     TRUE,  3),
  ('Tamil',       'tamil',       FALSE, 4),
  ('Sinhala',     'sinhala',     FALSE, 5),
  ('History',     'history',     FALSE, 6);

-- Mathematics, Science, English, History for Grades 10 & 11 in every medium
INSERT IGNORE INTO subject_offerings (language_id, grade_id, subject_id, display_order)
SELECT l.id, g.id, s.id, s.display_order
FROM languages l
CROSS JOIN grades g
CROSS JOIN subjects s
WHERE g.slug IN ('grade-10', 'grade-11')
  AND s.slug IN ('mathematics', 'science', 'english', 'history');

-- First-language subject per medium
INSERT IGNORE INTO subject_offerings (language_id, grade_id, subject_id, display_order)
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
INSERT IGNORE INTO units (subject_offering_id, term_id, unit_number, title, display_order)
WITH RECURSIVE seq (n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM seq WHERE n < 3
)
SELECT so.id, t.id, seq.n, CONCAT('Unit ', LPAD(seq.n, 2, '0')), seq.n
FROM subject_offerings so
JOIN grades g   ON g.id = so.grade_id AND g.slug = 'grade-10'
JOIN subjects s ON s.id = so.subject_id AND s.slug IN ('mathematics', 'science')
JOIN terms t    ON t.slug = 'term-1'
CROSS JOIN seq;

-- Sample products
INSERT IGNORE INTO products (product_type_id, subject_offering_id, term_id, unit_id, name, slug,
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
SELECT p.id, 'INITIAL_STOCK', p.stock_quantity, p.stock_quantity, 'Sample data'
FROM products p
WHERE p.stock_quantity > 0
  AND NOT EXISTS (SELECT 1 FROM inventory_transactions it WHERE it.product_id = p.id);

-- One sample guest order (PENDING)
INSERT IGNORE INTO orders (order_number, customer_name, customer_phone, address_line1, city, district, status, total_amount)
VALUES ('ANF-2026-000001', 'Sample Customer', '+94770000000', 'No. 1, Sample Road', 'Colombo', 'Colombo', 'PENDING', 0);

UPDATE number_sequences SET seq_value = GREATEST(seq_value, 1) WHERE name = 'ORDER_NUMBER';

INSERT IGNORE INTO order_items (order_id, product_id, product_name, unit_price, quantity)
SELECT o.id, p.id, p.name, p.price, 2
FROM orders o
JOIN products p ON p.slug IN ('g10-maths-t1-u01-practice-papers-tamil', 'g10-maths-t1-revision-pack-tamil')
WHERE o.order_number = 'ANF-2026-000001';

UPDATE orders o
SET o.total_amount = (SELECT COALESCE(SUM(oi.line_total), 0) FROM order_items oi WHERE oi.order_id = o.id)
WHERE o.order_number = 'ANF-2026-000001';

INSERT INTO order_status_history (order_id, from_status, to_status, note)
SELECT o.id, NULL, 'PENDING', 'Order placed on website' FROM orders o
WHERE o.order_number = 'ANF-2026-000001'
  AND NOT EXISTS (SELECT 1 FROM order_status_history h WHERE h.order_id = o.id);

-- Development placeholders for empty settings (the owner sets real values in Admin › Settings)
UPDATE website_settings SET setting_value = 'Educational books & papers for every grade'
 WHERE setting_key = 'home.hero_title' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = 'Textbooks, model papers, past papers and revision packs in Tamil, Sinhala and English medium – order in minutes and confirm on WhatsApp.'
 WHERE setting_key = 'home.hero_subtitle' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = 'Books & papers for Sri Lankan students'
 WHERE setting_key = 'business.tagline' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = '94770000000'
 WHERE setting_key = 'contact.whatsapp_number' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = '+94770000000'
 WHERE setting_key = 'contact.phone' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = 'anftech.edu@gmail.com'
 WHERE setting_key = 'contact.email' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = 'Old Kalmunai Road, Kattankudy, Batticaloa, Sri Lanka.'
 WHERE setting_key = 'contact.address' AND setting_value IS NULL;
UPDATE website_settings SET setting_value = 'ANF TECH supplies educational books and exam papers for Grades 1–13 in Tamil, Sinhala and English medium.\n\nThis is placeholder text. Replace it from Admin › Settings › About Us.'
 WHERE setting_key = 'about.content' AND setting_value IS NULL;
