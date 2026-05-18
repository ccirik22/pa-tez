const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const uploadDir = path.join(__dirname, '..', 'uploads', 'expert-consult');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

async function ensureExpertConsultTable() {
  try {
    await pool.execute(`
      ALTER TABLE users
      ADD COLUMN is_expert TINYINT(1) NOT NULL DEFAULT 0
    `).catch(() => {});

    await pool.execute(`
      CREATE TABLE IF NOT EXISTS expert_consultations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        message TEXT NOT NULL,
        media_filename VARCHAR(255) NULL,
        media_mimetype VARCHAR(128) NULL,
        expert_feedback TEXT NULL,
        expert_feedback_by INT NULL,
        expert_feedback_at TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_week (user_id, created_at),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);

    await pool.execute(`
      ALTER TABLE expert_consultations
      ADD COLUMN expert_feedback_by INT NULL
    `).catch(() => {});
    await pool.execute(`
      ALTER TABLE expert_consultations
      ADD COLUMN expert_feedback_at TIMESTAMP NULL
    `).catch(() => {});
  } catch (e) {
    console.error('ensureExpertConsultTable error:', e.message);
  }
}

async function requireExpertUser(req, res, next) {
  try {
    await ensureExpertConsultTable();
    const [rows] = await pool.execute(
      'SELECT id, is_expert FROM users WHERE id = ? LIMIT 1',
      [req.user.userId]
    );
    if (!rows.length || Number(rows[0].is_expert) !== 1) {
      return res.status(403).json({ error: 'Bu islem sadece uzman (hoca) hesaplari icindir.' });
    }
    next();
  } catch (e) {
    console.error('requireExpertUser error:', e);
    res.status(500).json({ error: 'Sunucu hatasi' });
  }
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = (path.extname(file.originalname) || '').toLowerCase();
    cb(null, `user-${req.user.userId}-${uniqueSuffix}${ext || ''}`);
  }
});

const allowedExt = /\.(jpe?g|png|webp|gif|mp4|webm|mov|quicktime)$/i;
const allowedMime =
  /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime|x-msvideo))$/i;

const upload = multer({
  storage,
  limits: { fileSize: 80 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const extOk = allowedExt.test(path.extname(file.originalname).toLowerCase());
    const mimeOk = allowedMime.test(file.mimetype || '');
    if (extOk && mimeOk) {
      return cb(null, true);
    }
    cb(new Error('Geçersiz dosya türü. Fotoğraf (JPEG, PNG, WebP) veya video (MP4, WEBM, MOV) yükleyin.'));
  }
});

/** Uzman hesabı için son kullanıcı mesajları */
router.get('/expert/inbox', authenticateToken, requireExpertUser, async (req, res) => {
  try {
    await ensureExpertConsultTable();
    const [rows] = await pool.execute(
      `SELECT c.id, c.user_id, u.name AS user_name, u.email AS user_email,
              c.message, c.media_filename, c.media_mimetype,
              c.expert_feedback, c.expert_feedback_by, c.expert_feedback_at, c.created_at
       FROM expert_consultations c
       JOIN users u ON u.id = c.user_id
       ORDER BY c.created_at DESC
       LIMIT 100`
    );
    res.json(rows);
  } catch (e) {
    console.error('expertConsult pt-pending:', e);
    res.status(500).json({ error: 'Sunucu hatası' });
  }
});

/** Uzman hesabı geri bildirim yazar -> kullaniciya uygulamada görünür */
router.post('/expert/reply', authenticateToken, requireExpertUser, async (req, res) => {
  try {
    await ensureExpertConsultTable();
    const consultationId = Number(req.body.consultationId);
    const feedback = (req.body.feedback || '').trim();
    if (!consultationId || consultationId < 1) {
      return res.status(400).json({ error: 'consultationId gerekli.' });
    }
    if (feedback.length < 3) {
      return res.status(400).json({ error: 'Geri bildirim en az 3 karakter olmalı.' });
    }
    if (feedback.length > 12000) {
      return res.status(400).json({ error: 'Geri bildirim çok uzun.' });
    }
    const [r] = await pool.execute(
      `UPDATE expert_consultations
       SET expert_feedback = ?, expert_feedback_by = ?, expert_feedback_at = CURRENT_TIMESTAMP
       WHERE id = ?`,
      [feedback, req.user.userId, consultationId]
    );
    if (r.affectedRows === 0) {
      return res.status(404).json({ error: 'Kayıt bulunamadı.' });
    }
    res.json({ ok: true, id: consultationId });
  } catch (e) {
    console.error('expertConsult pt-reply:', e);
    res.status(500).json({ error: 'Sunucu hatası' });
  }
});

/** Uzman hesap mesaj siler */
router.delete('/expert/message/:id', authenticateToken, requireExpertUser, async (req, res) => {
  try {
    await ensureExpertConsultTable();
    const consultationId = Number(req.params.id || 0);
    if (!consultationId) {
      return res.status(400).json({ error: 'Gecersiz mesaj id.' });
    }

    const [rows] = await pool.execute(
      'SELECT id, media_filename FROM expert_consultations WHERE id = ? LIMIT 1',
      [consultationId]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Mesaj bulunamadi.' });
    }

    const mediaFilename = rows[0].media_filename;
    const [del] = await pool.execute('DELETE FROM expert_consultations WHERE id = ?', [consultationId]);
    if (del.affectedRows === 0) {
      return res.status(404).json({ error: 'Mesaj bulunamadi.' });
    }

    if (mediaFilename) {
      const mediaPath = path.join(uploadDir, mediaFilename);
      if (fs.existsSync(mediaPath)) {
        try {
          fs.unlinkSync(mediaPath);
        } catch (_) {}
      }
    }

    res.json({ ok: true, id: consultationId });
  } catch (e) {
    console.error('expertConsult delete:', e);
    res.status(500).json({ error: 'Sunucu hatasi' });
  }
});

router.get('/mine', authenticateToken, async (req, res) => {
  try {
    await ensureExpertConsultTable();
    const [rows] = await pool.execute(
      `SELECT id, message, media_filename, media_mimetype,
              expert_feedback, expert_feedback_by, expert_feedback_at, created_at
       FROM expert_consultations
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.userId]
    );
    res.json(rows);
  } catch (e) {
    console.error('expertConsult mine:', e && e.stack ? e.stack : e);
    res.status(500).json({ error: 'Sunucu hatası' });
  }
});

router.post(
  '/submit',
  authenticateToken,
  (req, res, next) => {
    upload.single('media')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          return res.status(400).json({ error: 'Dosya boyutu en fazla 80 MB olabilir.' });
        }
        return res.status(400).json({ error: err.message || 'Yükleme hatası' });
      }
      next();
    });
  },
  async (req, res) => {
    try {
      await ensureExpertConsultTable();

      const [users] = await pool.execute(
        'SELECT id, name, is_premium FROM users WHERE id = ?',
        [req.user.userId]
      );
      if (!users.length || Number(users[0].is_premium) !== 1) {
        if (req.file) {
          try {
            fs.unlinkSync(req.file.path);
          } catch (_) {}
        }
        return res.status(403).json({ error: 'Bu özellik yalnızca premium üyeler içindir.' });
      }

      const message = (req.body.message || '').trim();
      if (message.length < 10) {
        if (req.file) {
          try {
            fs.unlinkSync(req.file.path);
          } catch (_) {}
        }
        return res.status(400).json({ error: 'Mesajınız en az 10 karakter olmalıdır.' });
      }
      if (message.length > 8000) {
        if (req.file) {
          try {
            fs.unlinkSync(req.file.path);
          } catch (_) {}
        }
        return res.status(400).json({ error: 'Mesaj çok uzun.' });
      }

      const mediaFilename = req.file ? req.file.filename : null;
      const mediaMimetype = req.file ? req.file.mimetype : null;

      const [ins] = await pool.execute(
        `INSERT INTO expert_consultations (user_id, message, media_filename, media_mimetype)
         VALUES (?, ?, ?, ?)`,
        [req.user.userId, message, mediaFilename, mediaMimetype]
      );

      const consultationId = ins.insertId;
      const mediaPublicPath = mediaFilename ? `/uploads/expert-consult/${mediaFilename}` : null;

      res.status(201).json({
        id: consultationId,
        message: 'Mesajiniz hocaya iletildi. Yanit geldiginde gecmiste gorunecek.',
        mediaPublicPath
      });
    } catch (e) {
      console.error('expertConsult submit:', e);
      if (req.file) {
        try {
          fs.unlinkSync(req.file.path);
        } catch (_) {}
      }
      res.status(500).json({ error: 'Sunucu hatası' });
    }
  }
);

module.exports = router;
