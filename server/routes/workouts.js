const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

// Log workout
router.post('/log', authenticateToken, async (req, res) => {
  try {
    const { exercise_id, weight_kg, reps, workout_date, note } = req.body;

    if (!exercise_id || !workout_date) {
      return res.status(400).json({ error: 'Exercise ID and workout date are required' });
    }

    const [result] = await pool.execute(
      'INSERT INTO workout_logs (user_id, exercise_id, weight_kg, reps, workout_date, note) VALUES (?, ?, ?, ?, ?, ?)',
      [req.user.userId, exercise_id, weight_kg || null, reps || null, workout_date, note || null]
    );

    res.status(201).json({
      message: 'Workout logged successfully',
      logId: result.insertId
    });
  } catch (error) {
    console.error('Log workout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get workout logs
router.get('/logs', authenticateToken, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    let query = `
      SELECT wl.*, e.name as exercise_name, e.muscle_group 
      FROM workout_logs wl 
      JOIN exercises e ON wl.exercise_id = e.id 
      WHERE wl.user_id = ?
    `;
    const params = [req.user.userId];

    if (start_date && end_date) {
      query += ' AND wl.workout_date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    }

    query += ' ORDER BY wl.workout_date DESC, wl.id DESC';

    const [logs] = await pool.execute(query, params);

    res.json(logs);
  } catch (error) {
    console.error('Get workout logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete workout log
router.delete('/log/:id', authenticateToken, async (req, res) => {
  try {
    const logId = Number(req.params.id || 0);
    if (!logId) {
      return res.status(400).json({ error: 'Gecersiz log id' });
    }

    const [result] = await pool.execute(
      'DELETE FROM workout_logs WHERE id = ? AND user_id = ?',
      [logId, req.user.userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Kayit bulunamadi' });
    }

    res.json({ ok: true, id: logId });
  } catch (error) {
    console.error('Delete workout log error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get all exercises
router.get('/exercises', authenticateToken, async (req, res) => {
  try {
    const [exercises] = await pool.execute(
      'SELECT * FROM exercises ORDER BY name'
    );

    res.json(exercises);
  } catch (error) {
    console.error('Get exercises error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

