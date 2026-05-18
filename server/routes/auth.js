const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const pool = require('../config/database');
const { JWT_SECRET } = require('../middleware/auth');
const jwt = require('jsonwebtoken');
const stripe = require('../config/stripe');

async function ensurePremiumPaymentsTable() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS premium_paid_sessions (
      id INT AUTO_INCREMENT PRIMARY KEY,
      stripe_session_id VARCHAR(255) NOT NULL UNIQUE,
      used TINYINT(1) DEFAULT 0,
      used_by_user_id INT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);
}

async function resolveOrCreateStripeCustomer({ email, name }) {
  const cleanEmail = typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ? email.trim()
    : undefined;
  const cleanName = typeof name === 'string' && name.trim() ? name.trim() : undefined;

  if (cleanEmail) {
    const existing = await stripe.customers.list({ email: cleanEmail, limit: 1 });
    if (existing.data.length > 0) {
      return existing.data[0];
    }
  }

  return stripe.customers.create({
    email: cleanEmail,
    name: cleanName,
    metadata: { source: 'adaptai_mobile' }
  });
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, gender } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    // Check if user exists
    const [existingUsers] = await pool.execute(
      'SELECT id FROM users WHERE email = ?',
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'User already exists' });
    }

    // Hash password
    const password_hash = await bcrypt.hash(password, 10);

    // Create user
    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password_hash, gender, is_premium) VALUES (?, ?, ?, ?, ?)',
      [name, email, password_hash, gender || null, 0]
    );

    const token = jwt.sign(
      { userId: result.insertId, email, is_premium: 0, is_expert: 0 },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User created successfully',
      token,
      user: {
        id: result.insertId,
        name,
        email,
        is_premium: 0,
        is_expert: 0
      }
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    // Find user
    const [users] = await pool.execute(
      'SELECT * FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      {
        userId: user.id,
        email: user.email,
        is_premium: user.is_premium,
        is_expert: Number(user.is_expert || 0)
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        is_premium: user.is_premium,
        is_expert: Number(user.is_expert || 0)
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Premium payment - create Stripe PaymentIntent
router.post('/premium/create-checkout-session', async (req, res) => {
  try {
    await ensurePremiumPaymentsTable();

    // Stripe minimumu: toplam tutar en az $0.50 karşılığı olmalı.
    // TRY kuruna göre güvenli kalmak için 30 TRY kullanıyoruz.
    const premiumAmountKurus = 3000; // 30.00 TRY

    const paymentIntent = await stripe.paymentIntents.create({
      amount: premiumAmountKurus,
      currency: 'try',
      automatic_payment_methods: { enabled: true },
      description: 'AdaptAI Premium Kayit',
      metadata: {
        type: 'premium_register'
      }
    });

    await pool.execute(
      'INSERT INTO premium_paid_sessions (stripe_session_id, used) VALUES (?, 0)',
      [paymentIntent.id]
    );

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id
    });
  } catch (error) {
    console.error('Premium checkout session error:', error);
    res.status(500).json({ error: 'Ödeme oturumu oluşturulamadı', details: error.message });
  }
});

// Premium payment - mobile PaymentSheet init
router.post('/premium/mobile/payment-sheet-init', async (req, res) => {
  try {
    await ensurePremiumPaymentsTable();
    const { email, name } = req.body || {};

    const customer = await resolveOrCreateStripeCustomer({ email, name });
    const ephemeralKey = await stripe.ephemeralKeys.create(
      { customer: customer.id },
      { apiVersion: '2024-06-20' }
    );

    const paymentIntent = await stripe.paymentIntents.create({
      amount: 3000,
      currency: 'try',
      customer: customer.id,
      automatic_payment_methods: { enabled: true },
      description: 'AdaptAI Premium Mobile Kayit',
      metadata: {
        type: 'premium_register_mobile'
      }
    });

    await pool.execute(
      'INSERT IGNORE INTO premium_paid_sessions (stripe_session_id, used) VALUES (?, 0)',
      [paymentIntent.id]
    );

    res.json({
      paymentIntentClientSecret: paymentIntent.client_secret,
      customerId: customer.id,
      ephemeralKeySecret: ephemeralKey.secret,
      paymentIntentId: paymentIntent.id
    });
  } catch (error) {
    console.error('Mobile payment sheet init error:', error);
    res.status(500).json({ error: 'Mobil odeme baslatilamadi', details: error.message });
  }
});

// Premium payment - verify PaymentIntent is paid and usable
router.get('/premium/verify-session', async (req, res) => {
  try {
    await ensurePremiumPaymentsTable();
    const paymentIntentId = req.query.payment_intent_id || req.query.session_id;
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'payment_intent_id required' });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (!paymentIntent || paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ error: 'Ödeme tamamlanmamış görünüyor.' });
    }

    const [sessionRows] = await pool.execute(
      'SELECT used FROM premium_paid_sessions WHERE stripe_session_id = ?',
      [paymentIntentId]
    );
    if (sessionRows.length > 0 && Number(sessionRows[0].used) === 1) {
      return res.status(400).json({ error: 'Bu ödeme oturumu daha once kullanildi.' });
    }

    if (sessionRows.length === 0) {
      await pool.execute(
        'INSERT INTO premium_paid_sessions (stripe_session_id, used) VALUES (?, 0)',
        [paymentIntentId]
      );
    }

    res.json({ valid: true });
  } catch (error) {
    console.error('Premium verify session error:', error);
    res.status(500).json({ error: 'Odeme dogrulanamadi', details: error.message });
  }
});

// Premium register after successful payment
router.post('/premium/register-after-payment', async (req, res) => {
  try {
    await ensurePremiumPaymentsTable();
    const {
      session_id,
      payment_intent_id,
      name,
      email,
      password,
      gender,
      height_cm,
      weight_kg,
      age,
      experience_level,
      weekly_training_days,
      training_location
    } = req.body;

    const paymentIntentId = payment_intent_id || session_id;
    if (!paymentIntentId) {
      return res.status(400).json({ error: 'payment_intent_id gerekli' });
    }
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (!paymentIntent || paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ error: 'Odeme tamamlanmamis.' });
    }

    const [sessionRows] = await pool.execute(
      'SELECT used FROM premium_paid_sessions WHERE stripe_session_id = ?',
      [paymentIntentId]
    );
    if (sessionRows.length > 0 && Number(sessionRows[0].used) === 1) {
      return res.status(400).json({ error: 'Bu odeme oturumu daha once kullanildi.' });
    }

    const [existingUsers] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'Bu e-posta ile kayitli kullanici zaten var.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [created] = await pool.execute(
      `INSERT INTO users
        (name, email, password_hash, gender, height_cm, weight_kg, age, experience_level, weekly_training_days, training_location, is_premium)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        name,
        email,
        password_hash,
        gender || null,
        height_cm || null,
        weight_kg || null,
        age || null,
        experience_level || null,
        weekly_training_days || null,
        training_location || null
      ]
    );

    const userId = created.insertId;

    if (sessionRows.length === 0) {
      await pool.execute(
        'INSERT INTO premium_paid_sessions (stripe_session_id, used, used_by_user_id) VALUES (?, 1, ?)',
        [paymentIntentId, userId]
      );
    } else {
      await pool.execute(
        'UPDATE premium_paid_sessions SET used = 1, used_by_user_id = ? WHERE stripe_session_id = ?',
        [userId, paymentIntentId]
      );
    }

    try {
      await pool.execute(
        `INSERT INTO subscriptions (user_id, platform, purchase_token, start_date, end_date)
         VALUES (?, ?, ?, NOW(), NULL)`,
        [userId, 'stripe', paymentIntentId]
      );
    } catch (e) {
      console.warn('subscriptions insert skipped:', e.message);
    }

    const token = jwt.sign(
      { userId, email, is_premium: 1, is_expert: 0 },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Ödeme başarılı',
      token,
      user: {
        id: userId,
        name,
        email,
        is_premium: 1,
        is_expert: 0
      }
    });
  } catch (error) {
    console.error('Premium register-after-payment error:', error);
    res.status(500).json({ error: 'Premium kayit basarisiz', details: error.message });
  }
});

// Premium register after successful mobile PaymentSheet payment
router.post('/premium/mobile/register-after-payment', async (req, res) => {
  try {
    await ensurePremiumPaymentsTable();
    const {
      paymentIntentId,
      name,
      email,
      password,
      gender,
      height_cm,
      weight_kg,
      age,
      experience_level,
      weekly_training_days,
      training_location
    } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({ error: 'paymentIntentId gerekli' });
    }

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }

    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    if (!paymentIntent || paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ error: 'Odeme tamamlanmamis.' });
    }

    const [sessionRows] = await pool.execute(
      'SELECT used FROM premium_paid_sessions WHERE stripe_session_id = ?',
      [paymentIntentId]
    );
    if (sessionRows.length > 0 && Number(sessionRows[0].used) === 1) {
      return res.status(400).json({ error: 'Bu odeme oturumu daha once kullanildi.' });
    }

    const [existingUsers] = await pool.execute('SELECT id FROM users WHERE email = ?', [email]);
    if (existingUsers.length > 0) {
      return res.status(400).json({ error: 'Bu e-posta ile kayitli kullanici zaten var.' });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const [created] = await pool.execute(
      `INSERT INTO users
        (name, email, password_hash, gender, height_cm, weight_kg, age, experience_level, weekly_training_days, training_location, is_premium)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        name,
        email,
        password_hash,
        gender || null,
        height_cm || null,
        weight_kg || null,
        age || null,
        experience_level || null,
        weekly_training_days || null,
        training_location || null
      ]
    );

    const userId = created.insertId;

    if (sessionRows.length === 0) {
      await pool.execute(
        'INSERT INTO premium_paid_sessions (stripe_session_id, used, used_by_user_id) VALUES (?, 1, ?)',
        [paymentIntentId, userId]
      );
    } else {
      await pool.execute(
        'UPDATE premium_paid_sessions SET used = 1, used_by_user_id = ? WHERE stripe_session_id = ?',
        [userId, paymentIntentId]
      );
    }

    try {
      await pool.execute(
        `INSERT INTO subscriptions (user_id, platform, purchase_token, start_date, end_date)
         VALUES (?, ?, ?, NOW(), NULL)`,
        [userId, 'stripe', paymentIntentId]
      );
    } catch (e) {
      console.warn('subscriptions insert skipped:', e.message);
    }

    const token = jwt.sign(
      { userId, email, is_premium: 1, is_expert: 0 },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Mobil odeme basarili',
      token,
      user: {
        id: userId,
        name,
        email,
        is_premium: 1,
        is_expert: 0
      }
    });
  } catch (error) {
    console.error('Premium mobile register-after-payment error:', error);
    res.status(500).json({ error: 'Premium mobil kayit basarisiz', details: error.message });
  }
});

module.exports = router;

