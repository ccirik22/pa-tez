const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const openai = require('../config/openai');

// Configure multer for file uploads (absolute path)
const uploadDir = path.join(__dirname, '..', 'uploads', 'body-analysis');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = (path.extname(file.originalname) || '').toLowerCase() || '.jpg';
    cb(null, `user-${req.user.userId}-${uniqueSuffix}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Analyze body
router.post('/analyze', authenticateToken, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Photo is required' });
    }

    // Get user profile
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [req.user.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];

    // Standard users can use body analysis only once
    if (!Number(user.is_premium)) {
      const [analysisCountRows] = await pool.execute(
        'SELECT COUNT(*) AS total FROM body_analysis WHERE user_id = ?',
        [req.user.userId]
      );
      const total = Number(analysisCountRows[0]?.total || 0);
      if (total >= 1) {
        return res.status(403).json({
          error: 'Standart pakette vucut analizi 1 kez kullanilabilir. Daha fazla analiz icin premiuma gecin.',
          upgrade_required: true
        });
      }
    }

    // Calculate BMI
    let bmi = null;
    if (user.height_cm && user.weight_kg) {
      const heightM = user.height_cm / 100;
      bmi = (user.weight_kg / (heightM * heightM)).toFixed(2);
    }

    // Prepare image for OpenAI
    const imagePath = req.file.path;
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    // Call OpenAI Vision API (gpt-4o-mini supports vision)
    const mimeType = req.file.mimetype || 'image/jpeg';
    const dataUrl = `data:${mimeType};base64,${base64Image}`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "Sen deneyimli bir vücut geliştirme / fitness antrenörüsün. Sana gönderilen FOTOĞRAFA mutlaka bakıp, gördüğün vücut yapısına göre değerlendirme yapıyorsun. Sadece sayısal verilere dayanarak değil, fotoğraftaki duruş, kas grupları, oranlar ve genel görünümü dikkate alıyorsun. Yanıtın kısa ve net olsun: 2-3 cümlede güçlü yönleri, eksik veya geliştirilmesi gereken bölgeleri ve neye odaklanması gerektiğini yaz."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Bu fotoğraftaki kişiyi bir vücut antrenörü gözüyle değerlendir. FOTOĞRAFA BAK ve sadece gördüğün görüntüye + aşağıdaki verilere dayanarak 2-3 cümlelik kısa bir değerlendirme yaz: Neler iyi, hangi bölgeler / yönler eksik veya gelişmeli, buna göre neye odaklanmalı? Kullanıcı bilgileri (yardımcı olarak kullan): Yaş ${user.age || '-'}, Boy ${user.height_cm || '-'} cm, Kilo ${user.weight_kg || '-'} kg, BMI ${bmi || '-'}.`
            },
            {
              type: "image_url",
              image_url: {
                url: dataUrl
              }
            }
          ]
        }
      ],
      max_tokens: 500
    });

    const analysisResult = completion.choices[0].message.content;

    // Determine body type from analysis
    let bodyType = 'Bilinmiyor';
    if (analysisResult.toLowerCase().includes('ektomorf')) bodyType = 'Ektomorf';
    else if (analysisResult.toLowerCase().includes('mezomorf')) bodyType = 'Mezomorf';
    else if (analysisResult.toLowerCase().includes('endomorf')) bodyType = 'Endomorf';

    // Save to database (limit analysis_result length to avoid DB truncation)
    const photoUrl = `/uploads/body-analysis/${req.file.filename}`;
    const analysisResultTruncated = (analysisResult && analysisResult.length > 16000)
      ? analysisResult.substring(0, 16000)
      : analysisResult;

    const [result] = await pool.execute(
      'INSERT INTO body_analysis (user_id, bmi, body_type, photo_url, analysis_result, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
      [req.user.userId, bmi, bodyType, photoUrl, analysisResultTruncated]
    );

    res.json({
      message: 'Body analysis completed',
      analysis: {
        id: result.insertId,
        bmi,
        body_type: bodyType,
        photo_url: photoUrl,
        analysis_result: analysisResult
      }
    });
  } catch (error) {
    console.error('Body analysis error:', error);
    console.error('Body analysis error stack:', error.stack);
    const details = error.response?.data?.error?.message || error.message;
    res.status(500).json({
      error: 'Internal server error',
      details: details,
      code: error.code || null
    });
  }
});

// Get user's body analysis history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const [analyses] = await pool.execute(
      'SELECT * FROM body_analysis WHERE user_id = ? ORDER BY created_at DESC',
      [req.user.userId]
    );

    res.json(analyses);
  } catch (error) {
    console.error('Get body analysis history error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete body analysis
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, photo_url FROM body_analysis WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Analiz bulunamadı' });
    }

    await pool.execute(
      'DELETE FROM body_analysis WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    res.json({ message: 'Analiz silindi' });
  } catch (error) {
    console.error('Delete body analysis error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

