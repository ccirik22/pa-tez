-- Veritabanı kolonlarını kontrol et ve güncelle
-- Bu SQL'i MySQL'de çalıştırın

USE sportez;

-- experience_level kolonunun tipini kontrol et
SHOW COLUMNS FROM users LIKE 'experience_level';

-- Eğer VARCHAR ise ve kısa ise, boyutunu artır:
ALTER TABLE users MODIFY COLUMN experience_level VARCHAR(50);

-- Eğer ENUM ise, değerleri güncelle:
-- ALTER TABLE users MODIFY COLUMN experience_level ENUM('Başlangıç', 'Orta', 'İleri', 'Profesyonel') DEFAULT NULL;

-- training_location kolonunu da kontrol et
SHOW COLUMNS FROM users LIKE 'training_location';

-- Eğer kısa ise, boyutunu artır:
ALTER TABLE users MODIFY COLUMN training_location VARCHAR(50);

-- gender kolonunu da kontrol et
SHOW COLUMNS FROM users LIKE 'gender';

-- Eğer kısa ise, boyutunu artır:
ALTER TABLE users MODIFY COLUMN gender VARCHAR(20);

