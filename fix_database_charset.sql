-- Veritabanı karakter setini ve kolonları düzelt
USE sportez;

-- Tablonun karakter setini kontrol et
SHOW CREATE TABLE users;

-- experience_level kolonunu UTF8MB4 ile güncelle
ALTER TABLE users MODIFY COLUMN experience_level VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- training_location kolonunu da güncelle
ALTER TABLE users MODIFY COLUMN training_location VARCHAR(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- gender kolonunu da güncelle
ALTER TABLE users MODIFY COLUMN gender VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- name kolonunu da kontrol et
ALTER TABLE users MODIFY COLUMN name VARCHAR(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

