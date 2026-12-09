-- =============================================================================
-- V4 – Recognise returning visitors in the student information popup.
-- The browser keeps only a random visitor token; the database stores its
-- SHA-256 hash, so a leaked database row cannot be turned back into a token.
-- Existing rows keep NULL (those visitors simply see an empty form).
-- =============================================================================
ALTER TABLE student_enquiries
    ADD COLUMN visitor_token_hash VARCHAR(64) NULL AFTER whatsapp_number,
    ADD COLUMN updated_at         DATETIME(6) NULL AFTER created_at,  -- UTC, last time the visitor edited their details
    ADD CONSTRAINT uq_student_enquiries_visitor UNIQUE (visitor_token_hash);
