-- Günlük kalori ve su takibi tablosu
USE sportez;

CREATE TABLE IF NOT EXISTS daily_intake (
  user_id INT NOT NULL,
  log_date DATE NOT NULL,
  calories INT DEFAULT 0,
  water_ml INT DEFAULT 0,
  PRIMARY KEY (user_id, log_date),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
