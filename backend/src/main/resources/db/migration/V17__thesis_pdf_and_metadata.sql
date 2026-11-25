-- Rozšírenie záverečných prác o binárne uloženie PDF súboru, veľkosť, fakultu a dátum vypísania
ALTER TABLE theses ADD COLUMN IF NOT EXISTS pdf_data BYTEA;
ALTER TABLE theses ADD COLUMN IF NOT EXISTS pdf_content_type VARCHAR(120);
ALTER TABLE theses ADD COLUMN IF NOT EXISTS pdf_size_bytes BIGINT DEFAULT 0;
ALTER TABLE theses ADD COLUMN IF NOT EXISTS attachment_file_name VARCHAR(255);
ALTER TABLE theses ADD COLUMN IF NOT EXISTS license_accepted BOOLEAN DEFAULT TRUE;

ALTER TABLE thesis_topics ADD COLUMN IF NOT EXISTS faculty_code VARCHAR(16) DEFAULT 'FEI';
ALTER TABLE thesis_topics ADD COLUMN IF NOT EXISTS technologies VARCHAR(255);
