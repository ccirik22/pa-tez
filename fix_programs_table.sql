-- workout_programs tablosundaki goal kolonunu genişlet
USE sportez;

-- goal kolonunun mevcut durumunu kontrol et
SHOW COLUMNS FROM workout_programs LIKE 'goal';

-- goal kolonunu genişlet (Türkçe karakterler için UTF8MB4)
ALTER TABLE workout_programs MODIFY COLUMN goal VARCHAR(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- program_name kolonunu da kontrol et ve gerekirse genişlet
SHOW COLUMNS FROM workout_programs LIKE 'program_name';

ALTER TABLE workout_programs MODIFY COLUMN program_name VARCHAR(200) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

