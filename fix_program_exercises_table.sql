-- program_exercises tablosundaki rep_count kolonunu genişlet
USE sportez;

-- rep_count kolonunun mevcut durumunu kontrol et
SHOW COLUMNS FROM program_exercises LIKE 'rep_count';

-- rep_count kolonunu genişlet (Türkçe karakterler için UTF8MB4)
ALTER TABLE program_exercises MODIFY COLUMN rep_count VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;










