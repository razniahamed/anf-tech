-- =============================================================================
-- ANF TECH Online Bookstore – MySQL schema
-- Version : 0.2 (MySQL edition, 26 Nov 2026)
-- Target  : MySQL 9.7 LTS (8.4 LTS also supported) · InnoDB · utf8mb4
-- In the project this file becomes Flyway migration:
--   anftech-backend/src/main/resources/db/migration/V1__init_schema.sql
-- Conventions
--   * snake_case, plural table names, BIGINT AUTO_INCREMENT primary keys
--   * DATETIME(6) for all timestamps, always stored in UTC
--     (JDBC: connectionTimeZone=UTC&forceConnectionTimeZoneToSession=true,
--      Hibernate: hibernate.jdbc.time_zone=UTC); displayed in Asia/Colombo
--   * DECIMAL(10,2) for money (LKR) – never FLOAT/DOUBLE
--   * Status / type columns: VARCHAR + CHECK, mapped to Java enums (EnumType.STRING)
--   * Character set utf8mb4 / collation utf8mb4_0900_ai_ci (MySQL 8+ default):
--     stores Tamil & Sinhala; comparisons are case-insensitive
--   * InnoDB creates an index for every foreign key automatically
--   * MySQL has no partial unique indexes: "one cover image per product" and
--     "one default address per customer" are enforced in the service layer
-- =============================================================================

SET NAMES utf8mb4;

-- -----------------------------------------------------------------------------
-- 1. Security: roles, users, customer addresses
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code        VARCHAR(30)  NOT NULL,                 -- CUSTOMER | STAFF | SUPER_ADMIN
    name        VARCHAR(60)  NOT NULL,
    description VARCHAR(255),
    CONSTRAINT uq_roles_code UNIQUE (code)
) ENGINE = InnoDB;

CREATE TABLE users (
    id                    BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    role_id               BIGINT       NOT NULL,
    full_name             VARCHAR(120) NOT NULL,
    email                 VARCHAR(160) NOT NULL,      -- unique, case-insensitive via collation
    phone                 VARCHAR(20),                -- normalised +947XXXXXXXX
    password_hash         VARCHAR(100) NOT NULL,      -- BCrypt
    is_active             BOOLEAN      NOT NULL DEFAULT TRUE,
    failed_login_attempts INT          NOT NULL DEFAULT 0,
    locked_until          DATETIME(6),
    last_login_at         DATETIME(6),
    created_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at            DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_users_email UNIQUE (email),
    CONSTRAINT fk_users_role  FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE = InnoDB;

CREATE TABLE customer_addresses (
    id             BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id        BIGINT       NOT NULL,
    recipient_name VARCHAR(120) NOT NULL,
    phone          VARCHAR(20)  NOT NULL,
    address_line1  VARCHAR(200) NOT NULL,
    address_line2  VARCHAR(200),
    city           VARCHAR(100) NOT NULL,
    district       VARCHAR(50)  NOT NULL,             -- validated against 25 districts in backend
    is_default     BOOLEAN      NOT NULL DEFAULT FALSE, -- max one per user (service layer)
    created_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at     DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_customer_addresses_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 2. Catalogue taxonomy: languages, grades, subjects, subject_offerings, terms, units
-- -----------------------------------------------------------------------------
CREATE TABLE languages (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(60)  NOT NULL,              -- 'Tamil Medium'
    native_name   VARCHAR(60),                        -- 'தமிழ் மொழிமூலம்'
    slug          VARCHAR(80)  NOT NULL,              -- 'tamil'
    description   VARCHAR(255),
    image_path    VARCHAR(255),
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_languages_name UNIQUE (name),
    CONSTRAINT uq_languages_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE grades (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(40)  NOT NULL,              -- 'Grade 10'
    slug          VARCHAR(60)  NOT NULL,              -- 'grade-10'
    description   VARCHAR(255),
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_grades_name UNIQUE (name),
    CONSTRAINT uq_grades_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE subjects (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(100) NOT NULL,              -- master name, e.g. 'Mathematics'
    slug          VARCHAR(120) NOT NULL,
    description   VARCHAR(255),
    image_path    VARCHAR(255),
    is_popular    BOOLEAN      NOT NULL DEFAULT FALSE, -- homepage "Popular Categories"
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_subjects_name UNIQUE (name),
    CONSTRAINT uq_subjects_slug UNIQUE (slug)
) ENGINE = InnoDB;

-- "Subject X is offered for Grade Y in Medium Z"
CREATE TABLE subject_offerings (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    language_id   BIGINT       NOT NULL,
    grade_id      BIGINT       NOT NULL,
    subject_id    BIGINT       NOT NULL,
    local_name    VARCHAR(100),                       -- optional name in medium's script, e.g. 'கணிதம்'
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_subject_offerings UNIQUE (language_id, grade_id, subject_id),
    CONSTRAINT fk_subject_offerings_language FOREIGN KEY (language_id) REFERENCES languages (id),
    CONSTRAINT fk_subject_offerings_grade    FOREIGN KEY (grade_id)    REFERENCES grades (id),
    CONSTRAINT fk_subject_offerings_subject  FOREIGN KEY (subject_id)  REFERENCES subjects (id)
) ENGINE = InnoDB;

CREATE TABLE terms (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    name          VARCHAR(40)  NOT NULL,              -- '1st Term'
    slug          VARCHAR(60)  NOT NULL,              -- 'term-1'
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_terms_name UNIQUE (name),
    CONSTRAINT uq_terms_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE units (
    id                  BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    subject_offering_id BIGINT       NOT NULL,
    term_id             BIGINT       NOT NULL,
    unit_number         SMALLINT     NOT NULL,
    title               VARCHAR(150) NOT NULL,        -- 'Unit 01 – <topic>'
    description         VARCHAR(500),
    display_order       INT          NOT NULL DEFAULT 0,
    is_active           BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT ck_units_number   CHECK (unit_number > 0),
    CONSTRAINT uq_units_number   UNIQUE (subject_offering_id, term_id, unit_number),
    -- target of the composite FK from products (guarantees unit matches offering + term)
    CONSTRAINT uq_units_scope    UNIQUE (id, subject_offering_id, term_id),
    CONSTRAINT fk_units_offering FOREIGN KEY (subject_offering_id) REFERENCES subject_offerings (id),
    CONSTRAINT fk_units_term     FOREIGN KEY (term_id) REFERENCES terms (id)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 3. Products
-- -----------------------------------------------------------------------------
CREATE TABLE product_types (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    code          VARCHAR(40)  NOT NULL,              -- 'MODEL_PAPER'
    name          VARCHAR(80)  NOT NULL,              -- 'Model Paper'
    slug          VARCHAR(80)  NOT NULL,              -- 'model-paper' (URL filter)
    category      VARCHAR(10)  NOT NULL,
    display_order INT          NOT NULL DEFAULT 0,
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_product_types_code UNIQUE (code),
    CONSTRAINT uq_product_types_name UNIQUE (name),
    CONSTRAINT uq_product_types_slug UNIQUE (slug),
    CONSTRAINT ck_product_types_category CHECK (category IN ('BOOK', 'PAPER', 'OTHER'))
) ENGINE = InnoDB;

CREATE TABLE products (
    id                  BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_type_id     BIGINT        NOT NULL,
    subject_offering_id BIGINT        NOT NULL,
    term_id             BIGINT        NULL,           -- NULL = all terms / general
    unit_id             BIGINT        NULL,           -- NULL = not unit-specific
    name                VARCHAR(200)  NOT NULL,
    slug                VARCHAR(220)  NOT NULL,
    author              VARCHAR(150),
    publisher           VARCHAR(150),
    short_description   VARCHAR(300),
    description         TEXT,
    price               DECIMAL(10,2) NOT NULL,
    stock_quantity      INT           NOT NULL DEFAULT 0,
    low_stock_threshold INT           NOT NULL DEFAULT 5,
    is_active           BOOLEAN       NOT NULL DEFAULT TRUE,
    is_featured         BOOLEAN       NOT NULL DEFAULT FALSE,
    version             BIGINT        NOT NULL DEFAULT 0,          -- optimistic locking (@Version)
    created_by          BIGINT        NULL,
    created_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at          DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at          DATETIME(6)   NULL,                        -- soft delete
    CONSTRAINT uq_products_slug             UNIQUE (slug),
    CONSTRAINT ck_products_price            CHECK (price >= 0),
    CONSTRAINT ck_products_stock            CHECK (stock_quantity >= 0),
    CONSTRAINT ck_products_threshold        CHECK (low_stock_threshold >= 0),
    CONSTRAINT ck_products_unit_needs_term  CHECK (unit_id IS NULL OR term_id IS NOT NULL),
    CONSTRAINT fk_products_type     FOREIGN KEY (product_type_id)     REFERENCES product_types (id),
    CONSTRAINT fk_products_offering FOREIGN KEY (subject_offering_id) REFERENCES subject_offerings (id),
    CONSTRAINT fk_products_term     FOREIGN KEY (term_id)             REFERENCES terms (id),
    -- InnoDB skips this check when unit_id is NULL (product not tied to a unit)
    CONSTRAINT fk_products_unit_scope FOREIGN KEY (unit_id, subject_offering_id, term_id)
        REFERENCES units (id, subject_offering_id, term_id),
    CONSTRAINT fk_products_created_by FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE SET NULL,
    -- Browsing: offering + term (+ unit), live products
    INDEX ix_products_browse   (subject_offering_id, term_id, unit_id, is_active, deleted_at),
    -- Homepage sections
    INDEX ix_products_new      (is_active, deleted_at, created_at),
    INDEX ix_products_featured (is_featured, is_active, deleted_at, created_at),
    -- Low-stock / out-of-stock lists
    INDEX ix_products_stock    (deleted_at, stock_quantity),
    -- Search: MATCH(name, author, publisher) AGAINST (? IN BOOLEAN MODE)
    -- ngram parser works for Tamil/Sinhala as well as English; verify in Sprint 4
    FULLTEXT INDEX ft_products_search (name, author, publisher) WITH PARSER ngram
) ENGINE = InnoDB;

CREATE TABLE product_images (
    id            BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_id    BIGINT       NOT NULL,
    file_path     VARCHAR(255) NOT NULL,              -- 'products/42/9f1c…e2.webp'
    alt_text      VARCHAR(200),
    is_cover      BOOLEAN      NOT NULL DEFAULT FALSE, -- max one per product (service layer)
    display_order INT          NOT NULL DEFAULT 0,
    created_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_product_images_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    INDEX ix_product_images_product (product_id, display_order)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 4. Carts (registered customers only; guests keep their cart in localStorage)
-- -----------------------------------------------------------------------------
CREATE TABLE carts (
    id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id    BIGINT      NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT uq_carts_user UNIQUE (user_id),
    CONSTRAINT fk_carts_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE cart_items (
    id         BIGINT      NOT NULL AUTO_INCREMENT PRIMARY KEY,
    cart_id    BIGINT      NOT NULL,
    product_id BIGINT      NOT NULL,
    quantity   INT         NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    -- no price column: the cart always shows the current product price
    CONSTRAINT ck_cart_items_quantity CHECK (quantity BETWEEN 1 AND 99),
    CONSTRAINT uq_cart_items_product  UNIQUE (cart_id, product_id),
    CONSTRAINT fk_cart_items_cart     FOREIGN KEY (cart_id)    REFERENCES carts (id)    ON DELETE CASCADE,
    CONSTRAINT fk_cart_items_product  FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 5. Orders
-- -----------------------------------------------------------------------------
-- MySQL has no sequences. Order numbers (ANF-2026-000124) come from this table:
--   UPDATE number_sequences SET seq_value = LAST_INSERT_ID(seq_value + 1)
--    WHERE name = 'ORDER_NUMBER';
--   SELECT LAST_INSERT_ID();
-- run inside the order transaction (atomic; rolled back together with a failed order).
CREATE TABLE number_sequences (
    name       VARCHAR(40) NOT NULL PRIMARY KEY,
    seq_value BIGINT      NOT NULL DEFAULT 0
) ENGINE = InnoDB;

INSERT INTO number_sequences (name, seq_value) VALUES ('ORDER_NUMBER', 0);

CREATE TABLE orders (
    id                BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_number      VARCHAR(30)   NOT NULL,
    user_id           BIGINT        NULL,             -- NULL = guest
    -- customer & delivery snapshot (as entered at checkout; historical record)
    customer_name     VARCHAR(120)  NOT NULL,
    customer_phone    VARCHAR(20)   NOT NULL,
    customer_whatsapp VARCHAR(20),
    customer_email    VARCHAR(160),
    address_line1     VARCHAR(200)  NOT NULL,
    address_line2     VARCHAR(200),
    city              VARCHAR(100)  NOT NULL,
    district          VARCHAR(50)   NOT NULL,
    customer_note     VARCHAR(500),
    status            VARCHAR(30)   NOT NULL DEFAULT 'PENDING',
    total_amount      DECIMAL(12,2) NOT NULL,
    stock_deducted    BOOLEAN       NOT NULL DEFAULT FALSE,
    admin_note        TEXT,
    version           BIGINT        NOT NULL DEFAULT 0,
    created_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at        DATETIME(6)   NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    confirmed_at      DATETIME(6),
    delivered_at      DATETIME(6),
    cancelled_at      DATETIME(6),
    CONSTRAINT uq_orders_number UNIQUE (order_number),
    CONSTRAINT ck_orders_status CHECK (status IN ('PENDING', 'CONTACTED', 'CONFIRMED', 'PROCESSING',
                                                  'READY_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),
    CONSTRAINT ck_orders_total  CHECK (total_amount >= 0),
    CONSTRAINT fk_orders_user   FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    INDEX ix_orders_status_created (status, created_at),
    INDEX ix_orders_created        (created_at),
    INDEX ix_orders_phone          (customer_phone)
) ENGINE = InnoDB;

CREATE TABLE order_items (
    id           BIGINT        NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id     BIGINT        NOT NULL,
    product_id   BIGINT        NOT NULL,
    product_name VARCHAR(200)  NOT NULL,              -- snapshot
    unit_price   DECIMAL(10,2) NOT NULL,              -- snapshot
    quantity     INT           NOT NULL,
    line_total   DECIMAL(12,2) AS (unit_price * quantity) STORED,  -- generated, read-only
    CONSTRAINT ck_order_items_price    CHECK (unit_price >= 0),
    CONSTRAINT ck_order_items_quantity CHECK (quantity BETWEEN 1 AND 99),
    CONSTRAINT uq_order_items_product  UNIQUE (order_id, product_id),
    CONSTRAINT fk_order_items_order    FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product  FOREIGN KEY (product_id) REFERENCES products (id)
) ENGINE = InnoDB;

CREATE TABLE order_status_history (
    id          BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    order_id    BIGINT       NOT NULL,
    from_status VARCHAR(30),                          -- NULL for the initial PENDING row
    to_status   VARCHAR(30)  NOT NULL,
    note        VARCHAR(500),
    changed_by  BIGINT       NULL,                    -- NULL = customer/system
    changed_at  DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT fk_order_status_history_order FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_status_history_user  FOREIGN KEY (changed_by) REFERENCES users (id)  ON DELETE SET NULL,
    INDEX ix_order_status_history_order (order_id, changed_at)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 6. Inventory audit trail
-- -----------------------------------------------------------------------------
CREATE TABLE inventory_transactions (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    product_id       BIGINT       NOT NULL,
    transaction_type VARCHAR(30)  NOT NULL,
    quantity_change  INT          NOT NULL,
    quantity_after   INT          NOT NULL,
    order_id         BIGINT       NULL,
    note             VARCHAR(500),
    created_by       BIGINT       NULL,
    created_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT ck_inventory_tx_type   CHECK (transaction_type IN ('INITIAL_STOCK', 'RESTOCK', 'ADJUSTMENT',
                                                                  'ORDER_DEDUCTION', 'ORDER_RESTORE')),
    CONSTRAINT ck_inventory_tx_change CHECK (quantity_change <> 0),
    CONSTRAINT ck_inventory_tx_after  CHECK (quantity_after >= 0),
    CONSTRAINT fk_inventory_tx_product FOREIGN KEY (product_id) REFERENCES products (id),
    CONSTRAINT fk_inventory_tx_order   FOREIGN KEY (order_id)   REFERENCES orders (id) ON DELETE SET NULL,
    CONSTRAINT fk_inventory_tx_user    FOREIGN KEY (created_by) REFERENCES users (id)  ON DELETE SET NULL,
    INDEX ix_inventory_tx_product (product_id, created_at)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- 7. Website settings (key/value; allowed keys enforced by backend enum)
-- -----------------------------------------------------------------------------
CREATE TABLE website_settings (
    setting_key   VARCHAR(80)  NOT NULL PRIMARY KEY,  -- 'contact.whatsapp_number'
    setting_value TEXT,
    value_type    VARCHAR(20)  NOT NULL DEFAULT 'TEXT',
    group_name    VARCHAR(40)  NOT NULL,              -- tab in the Settings page
    is_public     BOOLEAN      NOT NULL DEFAULT TRUE, -- exposed via /api/settings/public
    updated_at    DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    updated_by    BIGINT       NULL,
    CONSTRAINT ck_website_settings_type CHECK (value_type IN ('TEXT', 'LONG_TEXT', 'PHONE', 'EMAIL', 'URL',
                                                              'IMAGE', 'NUMBER', 'BOOLEAN')),
    CONSTRAINT fk_website_settings_user FOREIGN KEY (updated_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE = InnoDB;

-- Production only (if Spring Session JDBC is adopted): Spring creates
-- SPRING_SESSION / SPRING_SESSION_ATTRIBUTES from its own schema-mysql.sql.

-- -----------------------------------------------------------------------------
-- 8. Student enquiries (website welcome popup)
--    Flyway: V3__student_enquiries_and_contact.sql + V4__student_enquiry_visitor_token.sql
-- -----------------------------------------------------------------------------
CREATE TABLE student_enquiries (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    student_name     VARCHAR(100) NOT NULL,
    location         VARCHAR(100) NOT NULL,
    whatsapp_number  VARCHAR(20)  NOT NULL,                -- normalised +947XXXXXXXX
    visitor_token_hash VARCHAR(64) NULL,                   -- SHA-256 of the browser's visitor token (V4)
    created_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6), -- UTC
    updated_at       DATETIME(6)  NULL,                    -- UTC, last edit by the visitor (V4)
    CONSTRAINT uq_student_enquiries_whatsapp UNIQUE (whatsapp_number),
    CONSTRAINT uq_student_enquiries_visitor  UNIQUE (visitor_token_hash),
    INDEX ix_student_enquiries_created  (created_at),
    INDEX ix_student_enquiries_location (location)
) ENGINE = InnoDB;
