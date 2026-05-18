const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Get user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const [users] = await pool.execute(
      'SELECT id, name, email, gender, height_cm, weight_kg, age, experience_level, weekly_training_days, training_location, is_premium, is_expert, created_at FROM users WHERE id = ?',
      [req.user.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(users[0]);
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const {
      name,
      gender,
      height_cm,
      weight_kg,
      age,
      experience_level,
      weekly_training_days,
      training_location
    } = req.body;

    console.log('Update profile request:', req.body);
    console.log('User ID:', req.user.userId);

    // Helper functions to clean values
    const cleanValue = (val) => {
      if (val === '' || val === null || val === undefined) return null;
      // Trim and limit length to avoid truncation
      const cleaned = String(val).trim();
      if (cleaned.length === 0) return null;
      // Limit to reasonable length for database
      return cleaned.substring(0, 50);
    };

    const cleanNumber = (val) => {
      if (val === '' || val === null || val === undefined) return null;
      if (typeof val === 'string' && val.trim() === '') return null;
      const num = Number(val);
      return isNaN(num) ? null : num;
    };

    // Map experience_level - ensure proper encoding
    const mapExperienceLevel = (val) => {
      if (!val) return null;
      // Normalize Turkish characters and ensure proper encoding
      const normalized = String(val).trim();
      if (normalized.length === 0) return null;
      // Limit length to be safe
      return normalized.substring(0, 50);
    };

    // Prepare values
    const nameValue = name ? name : null;
    const genderValue = cleanValue(gender);
    const heightValue = cleanNumber(height_cm);
    const weightValue = cleanNumber(weight_kg);
    const ageValue = cleanNumber(age);
    const experienceValue = mapExperienceLevel(cleanValue(experience_level));
    const weeklyDaysValue = cleanNumber(weekly_training_days);
    const locationValue = cleanValue(training_location);

    console.log('Cleaned values:', {
      name: nameValue,
      gender: genderValue,
      height_cm: heightValue,
      weight_kg: weightValue,
      age: ageValue,
      experience_level: experienceValue,
      weekly_training_days: weeklyDaysValue,
      training_location: locationValue
    });

    // Simple UPDATE query
    const query = `UPDATE users SET 
      name = COALESCE(?, name),
      gender = ?,
      height_cm = ?,
      weight_kg = ?,
      age = ?,
      experience_level = ?,
      weekly_training_days = ?,
      training_location = ?
    WHERE id = ?`;

    const values = [
      nameValue,
      genderValue,
      heightValue,
      weightValue,
      ageValue,
      experienceValue,
      weeklyDaysValue,
      locationValue,
      req.user.userId
    ];

    console.log('Executing query:', query);
    console.log('With values:', values);

    const [result] = await pool.execute(query, values);

    console.log('Update successful. Affected rows:', result.affectedRows);

    res.json({ message: 'Profile updated successfully' });
  } catch (error) {
    console.error('Update profile error:', error);
    console.error('Error message:', error.message);
    console.error('Error code:', error.code);
    if (error.sqlMessage) {
      console.error('SQL Message:', error.sqlMessage);
    }
    if (error.sql) {
      console.error('SQL:', error.sql);
    }
    res.status(500).json({ 
      error: 'Internal server error', 
      details: error.message,
      sqlMessage: error.sqlMessage || null,
      code: error.code || null
    });
  }
});

module.exports = router;

