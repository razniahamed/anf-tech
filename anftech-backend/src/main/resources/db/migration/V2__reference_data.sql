-- Reference data needed in every environment (Part A of database/sample-data.sql)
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
  ('contact.whatsapp_number',              NULL,       'PHONE',     'WHATSAPP', TRUE),
  ('contact.phone',                        NULL,       'PHONE',     'BUSINESS', TRUE),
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

