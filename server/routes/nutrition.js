const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const openai = require('../config/openai');

// Tablo yoksa oluştur
async function ensureDailyIntakeTable() {
  try {
    await pool.execute(`
      CREATE TABLE IF NOT EXISTS daily_intake (
        user_id INT NOT NULL,
        log_date DATE NOT NULL,
        calories INT DEFAULT 0,
        water_ml INT DEFAULT 0,
        PRIMARY KEY (user_id, log_date)
      )
    `);
  } catch (e) {
    console.error('ensureDailyIntakeTable error:', e.message);
  }
}

// Helper: BMI ve vücut durumu
function getBodyStatus(weight_kg, height_cm) {
  if (!weight_kg || !height_cm) return { bmi: null, status: 'unknown', label: 'Bilinmiyor', message: 'Boy ve kilo bilgilerinizi profilden girin.' };
  const heightM = height_cm / 100;
  const bmi = Math.round((weight_kg / (heightM * heightM)) * 10) / 10;
  let status, label, message;
  if (bmi < 18.5) {
    status = 'underweight';
    label = 'Zayıf';
    message = 'Bu sonuçlara göre vücut ağırlığınız idealin altında. Sağlıklı kilo almak için düzenli beslenme ve kaliteli kalori alımı önemlidir. Öğün sayınızı artırın, kuruyemiş ve sağlıklı yağlara yer verin; ağırlık antrenmanı ile kas kütlesini destekleyin.';
  } else if (bmi < 25) {
    status = 'normal';
    label = 'Normal';
    message = 'Bu sonuçlara göre vücut ağırlığınız normal aralıkta. Mevcut kilonuzu korumak için dengeli beslenmeye ve düzenli aktiviteye devam edin.';
  } else if (bmi < 30) {
    status = 'overweight';
    label = 'Fazla Kilolu';
    message = 'Bu sonuçlara göre vücut ağırlığınız idealin üzerinde. Kademeli kilo vermek için kalori açığı oluşturmanız ve hareketi artırmanız faydalı olacaktır. Porsiyon kontrolü ve düzenli egzersiz önerilir.';
  } else {
    status = 'obese';
    label = 'Obezite';
    message = 'Bu sonuçlara göre vücut ağırlığınız yüksek. Sağlıklı kilo vermek için bir diyetisyen veya hekimle görüşmeniz önerilir. Dengeli beslenme ve düzenli fiziksel aktivite temel adımlardır.';
  }
  return { bmi, status, label, message };
}

// Günlük kalori ihtiyacı (kaba tahmin - Mifflin-St Jeor BMR * aktivite)
function getRecommendedCalories(weight_kg, height_cm, age, gender) {
  if (!weight_kg || !height_cm) return 2000;
  let bmr;
  if (gender === 'Kadın') {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * (age || 30) - 161;
  } else {
    bmr = 10 * weight_kg + 6.25 * height_cm - 5 * (age || 30) + 5;
  }
  const tdee = bmr * 1.375; // hafif aktif
  return Math.round(Math.max(1200, Math.min(4000, tdee)));
}

// Günlük su (ml): kilo * 33
function getRecommendedWater(weight_kg) {
  if (!weight_kg) return 2500;
  return Math.round(weight_kg * 33);
}

// GET /api/nutrition/overview - Profil verilerine göre özet
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT height_cm, weight_kg, age, gender FROM users WHERE id = ?',
      [req.user.userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const u = users[0];
    const body = getBodyStatus(u.weight_kg, u.height_cm);
    const recommendedCalories = getRecommendedCalories(u.weight_kg, u.height_cm, u.age, u.gender);
    const recommendedWater = getRecommendedWater(u.weight_kg);
    res.json({
      ...body,
      recommendedCalories,
      recommendedWater,
      weight_kg: u.weight_kg,
      height_cm: u.height_cm,
    });
  } catch (error) {
    console.error('Nutrition overview error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/nutrition/today - Bugünkü kalori ve su
router.get('/today', authenticateToken, async (req, res) => {
  try {
    await ensureDailyIntakeTable();
    const today = new Date().toISOString().slice(0, 10);
    const [rows] = await pool.execute(
      'SELECT calories, water_ml FROM daily_intake WHERE user_id = ? AND log_date = ?',
      [req.user.userId, today]
    );
    if (rows.length === 0) {
      return res.json({ calories: 0, water_ml: 0 });
    }
    res.json({
      calories: rows[0].calories || 0,
      water_ml: rows[0].water_ml || 0,
    });
  } catch (error) {
    console.error('Nutrition today error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/nutrition/today - Bugünkü kalori ve su güncelle
router.put('/today', authenticateToken, async (req, res) => {
  try {
    await ensureDailyIntakeTable();
    const { calories, water_ml } = req.body;
    const today = new Date().toISOString().slice(0, 10);
    const cal = Number(calories);
    const water = Number(water_ml);
    let current = { calories: 0, water_ml: 0 };
    try {
      const [existing] = await pool.execute(
        'SELECT calories, water_ml FROM daily_intake WHERE user_id = ? AND log_date = ?',
        [req.user.userId, today]
      );
      if (existing[0]) current = existing[0];
    } catch (_) {}
    const newCal = Number.isNaN(cal) ? current.calories : cal;
    const newWater = Number.isNaN(water) ? current.water_ml : water;

    await pool.execute(
      `INSERT INTO daily_intake (user_id, log_date, calories, water_ml) 
       VALUES (?, ?, ?, ?) 
       ON DUPLICATE KEY UPDATE calories = VALUES(calories), water_ml = VALUES(water_ml)`,
      [req.user.userId, today, newCal, newWater]
    );
    res.json({ message: 'Güncellendi' });
  } catch (error) {
    console.error('Nutrition today update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/nutrition/meal-plan - OpenAI ile örnek günlük yemek listesi
router.post('/meal-plan', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT height_cm, weight_kg, age, gender FROM users WHERE id = ?',
      [req.user.userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const u = users[0];
    const body = getBodyStatus(u.weight_kg, u.height_cm);
    const recommendedCalories = getRecommendedCalories(u.weight_kg, u.height_cm, u.age, u.gender);

    const prompt = `Kullanıcı bilgileri:
- Günlük kalori hedefi: ${recommendedCalories} kcal
- Vücut durumu: ${body.label} (BMI ${body.bmi || '-'})
- Cinsiyet: ${u.gender || 'Belirtilmemiş'}
- Yaş: ${u.age || '-'}
- Boy: ${u.height_cm || '-'} cm
- Kilo: ${u.weight_kg || '-'} kg

Bu bilgilere göre 1 günlük örnek yemek listesi oluştur. Türk mutfağına uygun, gerçekçi yemekler yaz.
Her öğün için yemek adı ve yaklaşık kalorisi (kcal) ver. Toplam günlük kalori ${recommendedCalories} kcal civarında olsun.

Sadece aşağıdaki JSON formatında yanıt ver, başka metin ekleme:
{
  "insight": "Kullanıcıya özel kısa beslenme yorumu",
  "meals": [
    {
      "mealName": "Kahvaltı",
      "items": [
        { "food": "Yemek adı", "calories": 250 }
      ],
      "totalCalories": 450
    },
    {
      "mealName": "Öğle Yemeği",
      "items": [
        { "food": "Yemek adı", "calories": 400 }
      ],
      "totalCalories": 550
    },
    {
      "mealName": "Akşam Yemeği",
      "items": [
        { "food": "Yemek adı", "calories": 350 }
      ],
      "totalCalories": 500
    },
    {
      "mealName": "Ara Öğün",
      "items": [
        { "food": "Yemek adı", "calories": 150 }
      ],
      "totalCalories": 200
    }
  ]
}

En az 3 ana öğün (Kahvaltı, Öğle, Akşam) ve isteğe 1-2 ara öğün ekle. Her öğünde birkaç kalem olsun.
"insight" alanında boy/kilo/BMI durumuna göre kısa ama net bir yorum yaz.
Sadece JSON döndür.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'Sen bir diyetisyen asistanısın. Verilen bilgilere göre sadece geçerli JSON formatında örnek yemek listesi üretiyorsun. Başka açıklama yazma.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 1500,
    });

    let text = completion.choices[0].message.content.trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) text = jsonMatch[0];
    const data = JSON.parse(text);

    if (!data.meals || !Array.isArray(data.meals)) {
      return res.status(500).json({ error: 'Geçersiz yanıt formatı' });
    }

    res.json({
      mealPlan: data.meals,
      totalCalories: recommendedCalories,
      insight: data.insight || body.message,
      bodyComment: body.message,
      bodyLabel: body.label,
      bmi: body.bmi,
    });
  } catch (error) {
    console.error('Meal plan error:', error);
    res.status(500).json({
      error: 'Yemek listesi oluşturulamadı',
      details: error.message,
    });
  }
});

// GET /api/nutrition/insight - Boy/kilo bazlı AI yorumu
router.get('/insight', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT height_cm, weight_kg, age, gender FROM users WHERE id = ?',
      [req.user.userId]
    );
    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const u = users[0];
    const body = getBodyStatus(u.weight_kg, u.height_cm);
    const recommendedCalories = getRecommendedCalories(u.weight_kg, u.height_cm, u.age, u.gender);
    const recommendedWater = getRecommendedWater(u.weight_kg);

    const prompt = `Aşağıdaki profile göre kısa bir beslenme yorumu üret:
- Boy: ${u.height_cm || '-'} cm
- Kilo: ${u.weight_kg || '-'} kg
- Yaş: ${u.age || '-'}
- Cinsiyet: ${u.gender || 'Belirtilmemiş'}
- BMI: ${body.bmi || '-'} (${body.label})
- Günlük kalori hedefi: ${recommendedCalories} kcal
- Günlük su hedefi: ${recommendedWater} ml

Sadece tek bir kısa paragraf üret (maksimum 80 kelime). Tıbbi teşhis verme.`;

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'Sen bir beslenme koçusun. Kullanıcı için kısa, uygulanabilir, motive edici Türkçe öneri verirsin. Çok uzun yazmazsın.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.6,
      max_tokens: 220,
    });

    const insight = completion.choices?.[0]?.message?.content?.trim() || body.message;
    res.json({
      insight,
      bodyComment: body.message,
      bmi: body.bmi,
      bodyLabel: body.label,
      recommendedCalories,
      recommendedWater,
    });
  } catch (error) {
    console.error('Nutrition insight error:', error);
    res.status(500).json({
      error: 'Kişisel yorum oluşturulamadı',
      details: error.message,
    });
  }
});

module.exports = router;
