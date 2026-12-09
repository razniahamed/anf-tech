-- =============================================================================
-- V3 – Student information popup (Requirement 01) and new official contact
--      number (Requirement 02).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Student enquiries captured by the welcome popup on the public website.
-- One row per WhatsApp number: a visitor who submits again is not stored twice.
-- -----------------------------------------------------------------------------
CREATE TABLE student_enquiries (
    id               BIGINT       NOT NULL AUTO_INCREMENT PRIMARY KEY,
    student_name     VARCHAR(100) NOT NULL,
    location         VARCHAR(100) NOT NULL,
    whatsapp_number  VARCHAR(20)  NOT NULL,                -- normalised +947XXXXXXXX
    created_at       DATETIME(6)  NOT NULL DEFAULT CURRENT_TIMESTAMP(6), -- UTC
    CONSTRAINT uq_student_enquiries_whatsapp UNIQUE (whatsapp_number),
    INDEX ix_student_enquiries_created  (created_at),
    INDEX ix_student_enquiries_location (location)
) ENGINE = InnoDB;

-- -----------------------------------------------------------------------------
-- New official business number: +94 77 366 4619
--   contact.whatsapp_number -> wa.me format (digits only, no + or spaces)
--   contact.phone           -> display format, used for tel: links
-- -----------------------------------------------------------------------------
UPDATE website_settings SET setting_value = '94773664619'
 WHERE setting_key = 'contact.whatsapp_number';

UPDATE website_settings SET setting_value = '+94 77 366 4619'
 WHERE setting_key = 'contact.phone';
