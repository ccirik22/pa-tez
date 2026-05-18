const express = require('express');
const router = express.Router();
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');
const openai = require('../config/openai');
const PROGRAM_LIBRARY = {
  'Spor Salonu': {
    zayif: {
      'Genel Fitness': [
        [{ name: 'Goblet Squat', sets: 3, reps: '12' }, { name: 'Incline Push-Up', sets: 3, reps: '10-12' }, { name: 'Lat Pulldown', sets: 3, reps: '12' }, { name: 'Plank', sets: 3, reps: '30 sn' }],
        [{ name: 'Leg Press', sets: 3, reps: '12' }, { name: 'Dumbbell Bench Press', sets: 3, reps: '10' }, { name: 'Seated Row', sets: 3, reps: '12' }, { name: 'Walking Lunge', sets: 2, reps: '12/12' }],
        [{ name: 'Romanian Deadlift', sets: 3, reps: '10' }, { name: 'Shoulder Press Machine', sets: 3, reps: '12' }, { name: 'Cable Face Pull', sets: 3, reps: '15' }, { name: 'Crunch', sets: 3, reps: '15' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Barbell Squat', sets: 4, reps: '6-8' }, { name: 'Barbell Bench Press', sets: 4, reps: '6-8' }, { name: 'Bent Over Row', sets: 4, reps: '8' }, { name: 'Hanging Knee Raise', sets: 3, reps: '12' }],
        [{ name: 'Deadlift', sets: 4, reps: '5' }, { name: 'Incline Dumbbell Press', sets: 4, reps: '8-10' }, { name: 'Lat Pulldown', sets: 4, reps: '10' }, { name: 'Biceps Curl', sets: 3, reps: '10-12' }],
        [{ name: 'Leg Press', sets: 4, reps: '10' }, { name: 'Shoulder Press', sets: 4, reps: '8-10' }, { name: 'Cable Row', sets: 4, reps: '10' }, { name: 'Triceps Pushdown', sets: 3, reps: '12' }]
      ]
    },
    normal: {
      'Genel Fitness': [
        [{ name: 'Back Squat', sets: 3, reps: '10' }, { name: 'Push-Up', sets: 3, reps: '12' }, { name: 'Seated Row', sets: 3, reps: '12' }, { name: 'Mountain Climber', sets: 3, reps: '30 sn' }],
        [{ name: 'Romanian Deadlift', sets: 3, reps: '10' }, { name: 'Dumbbell Shoulder Press', sets: 3, reps: '12' }, { name: 'Lat Pulldown', sets: 3, reps: '12' }, { name: 'Plank', sets: 3, reps: '40 sn' }],
        [{ name: 'Leg Press', sets: 3, reps: '12' }, { name: 'Chest Press Machine', sets: 3, reps: '12' }, { name: 'Cable Face Pull', sets: 3, reps: '15' }, { name: 'Russian Twist', sets: 3, reps: '20' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Barbell Squat', sets: 5, reps: '5-6' }, { name: 'Bench Press', sets: 5, reps: '5-6' }, { name: 'Barbell Row', sets: 4, reps: '6-8' }, { name: 'Leg Raise', sets: 3, reps: '12' }],
        [{ name: 'Deadlift', sets: 4, reps: '4-5' }, { name: 'Overhead Press', sets: 4, reps: '6-8' }, { name: 'Pull-Up', sets: 4, reps: '6-10' }, { name: 'Hammer Curl', sets: 3, reps: '10' }],
        [{ name: 'Front Squat', sets: 4, reps: '6-8' }, { name: 'Incline Bench Press', sets: 4, reps: '8' }, { name: 'T-Bar Row', sets: 4, reps: '8' }, { name: 'Dips', sets: 3, reps: '8-10' }]
      ]
    },
    kilolu: {
      'Genel Fitness': [
        [{ name: 'Bodyweight Squat', sets: 3, reps: '12-15' }, { name: 'Chest Press Machine', sets: 3, reps: '12' }, { name: 'Lat Pulldown', sets: 3, reps: '12' }, { name: 'Treadmill Walk', sets: 1, reps: '20 dk' }],
        [{ name: 'Step-Up', sets: 3, reps: '10/10' }, { name: 'Seated Row', sets: 3, reps: '12' }, { name: 'Shoulder Press Machine', sets: 3, reps: '12' }, { name: 'Bike', sets: 1, reps: '15 dk' }],
        [{ name: 'Leg Press', sets: 3, reps: '12' }, { name: 'Dumbbell Floor Press', sets: 3, reps: '12' }, { name: 'Cable Row', sets: 3, reps: '12' }, { name: 'Plank', sets: 3, reps: '25 sn' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Leg Press', sets: 4, reps: '8-10' }, { name: 'Bench Press Machine', sets: 4, reps: '8-10' }, { name: 'Lat Pulldown', sets: 4, reps: '10' }, { name: 'Bird Dog', sets: 3, reps: '12/12' }],
        [{ name: 'Romanian Deadlift', sets: 4, reps: '8-10' }, { name: 'Shoulder Press', sets: 4, reps: '8-10' }, { name: 'Cable Row', sets: 4, reps: '10' }, { name: 'Farmer Walk', sets: 3, reps: '30 sn' }],
        [{ name: 'Goblet Squat', sets: 4, reps: '10' }, { name: 'Incline Dumbbell Press', sets: 4, reps: '8-10' }, { name: 'Assisted Pull-Up', sets: 4, reps: '8-10' }, { name: 'Plank', sets: 3, reps: '30 sn' }]
      ]
    }
  },
  Ev: {
    zayif: {
      'Genel Fitness': [
        [{ name: 'Vucut Agirligi Squat', sets: 3, reps: '15' }, { name: 'Diz Ustu Push-Up', sets: 3, reps: '10-12' }, { name: 'Superman', sets: 3, reps: '12' }, { name: 'Plank', sets: 3, reps: '30 sn' }],
        [{ name: 'Lunge', sets: 3, reps: '12/12' }, { name: 'Pike Push-Up', sets: 3, reps: '8-10' }, { name: 'Glute Bridge', sets: 3, reps: '15' }, { name: 'Dead Bug', sets: 3, reps: '12/12' }],
        [{ name: 'Step Squat', sets: 3, reps: '15' }, { name: 'Chair Dip', sets: 3, reps: '10' }, { name: 'Towel Row', sets: 3, reps: '12' }, { name: 'Mountain Climber', sets: 3, reps: '30 sn' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Bulgarian Split Squat', sets: 4, reps: '8/8' }, { name: 'Push-Up', sets: 4, reps: '10-12' }, { name: 'Towel Row', sets: 4, reps: '10-12' }, { name: 'Plank', sets: 3, reps: '40 sn' }],
        [{ name: 'Tempo Squat', sets: 4, reps: '10' }, { name: 'Pike Push-Up', sets: 4, reps: '8-10' }, { name: 'Single Leg Glute Bridge', sets: 4, reps: '10/10' }, { name: 'Reverse Crunch', sets: 3, reps: '15' }],
        [{ name: 'Jump Squat', sets: 4, reps: '10' }, { name: 'Diamond Push-Up', sets: 4, reps: '8-10' }, { name: 'Chair Dip', sets: 4, reps: '10-12' }, { name: 'Side Plank', sets: 3, reps: '30 sn' }]
      ]
    },
    normal: {
      'Genel Fitness': [
        [{ name: 'Squat', sets: 3, reps: '15' }, { name: 'Push-Up', sets: 3, reps: '12' }, { name: 'Glute Bridge', sets: 3, reps: '15' }, { name: 'Plank', sets: 3, reps: '40 sn' }],
        [{ name: 'Reverse Lunge', sets: 3, reps: '12/12' }, { name: 'Pike Push-Up', sets: 3, reps: '10' }, { name: 'Superman', sets: 3, reps: '15' }, { name: 'Mountain Climber', sets: 3, reps: '35 sn' }],
        [{ name: 'Wall Sit', sets: 3, reps: '45 sn' }, { name: 'Incline Push-Up', sets: 3, reps: '12-15' }, { name: 'Bird Dog', sets: 3, reps: '12/12' }, { name: 'Bicycle Crunch', sets: 3, reps: '20' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Bulgarian Split Squat', sets: 5, reps: '8/8' }, { name: 'Decline Push-Up', sets: 5, reps: '8-10' }, { name: 'Towel Row', sets: 5, reps: '8-10' }, { name: 'Hollow Hold', sets: 3, reps: '30 sn' }],
        [{ name: 'Single Leg Romanian Deadlift', sets: 4, reps: '10/10' }, { name: 'Diamond Push-Up', sets: 4, reps: '8-10' }, { name: 'Chair Dip', sets: 4, reps: '10-12' }, { name: 'Leg Raise', sets: 3, reps: '12' }],
        [{ name: 'Jump Lunge', sets: 4, reps: '10/10' }, { name: 'Archer Push-Up', sets: 4, reps: '6-8' }, { name: 'Glute Bridge March', sets: 4, reps: '14' }, { name: 'Plank Reach', sets: 3, reps: '16' }]
      ]
    },
    kilolu: {
      'Genel Fitness': [
        [{ name: 'Destekli Squat', sets: 3, reps: '12' }, { name: 'Wall Push-Up', sets: 3, reps: '12-15' }, { name: 'Glute Bridge', sets: 3, reps: '12' }, { name: 'Yerinde Yuruyus', sets: 1, reps: '15 dk' }],
        [{ name: 'Step Touch', sets: 3, reps: '60 sn' }, { name: 'Incline Push-Up', sets: 3, reps: '10-12' }, { name: 'Bird Dog', sets: 3, reps: '10/10' }, { name: 'Nefes Egzersizi', sets: 1, reps: '5 dk' }],
        [{ name: 'Chair Squat', sets: 3, reps: '12' }, { name: 'Wall Sit', sets: 3, reps: '30 sn' }, { name: 'Side Leg Raise', sets: 3, reps: '12/12' }, { name: 'Plank', sets: 3, reps: '20 sn' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Chair Squat', sets: 4, reps: '10-12' }, { name: 'Incline Push-Up', sets: 4, reps: '10-12' }, { name: 'Towel Row', sets: 4, reps: '10' }, { name: 'Dead Bug', sets: 3, reps: '10/10' }],
        [{ name: 'Step-Up', sets: 4, reps: '10/10' }, { name: 'Wall Push-Up', sets: 4, reps: '12' }, { name: 'Glute Bridge', sets: 4, reps: '12' }, { name: 'Plank', sets: 3, reps: '25 sn' }],
        [{ name: 'Lunge', sets: 4, reps: '8/8' }, { name: 'Chair Dip', sets: 4, reps: '8-10' }, { name: 'Superman', sets: 4, reps: '12' }, { name: 'Farmer Carry (Evde agirlikla)', sets: 3, reps: '30 sn' }]
      ]
    }
  },
  'Açık Alan': {
    zayif: {
      'Genel Fitness': [
        [{ name: 'Bodyweight Squat', sets: 3, reps: '15' }, { name: 'Bench Push-Up', sets: 3, reps: '12' }, { name: 'Walking Lunge', sets: 3, reps: '12/12' }, { name: 'Brisk Walk', sets: 1, reps: '20 dk' }],
        [{ name: 'Step-Up', sets: 3, reps: '12/12' }, { name: 'Bench Dip', sets: 3, reps: '10' }, { name: 'Plank', sets: 3, reps: '35 sn' }, { name: 'Jog', sets: 1, reps: '12 dk' }],
        [{ name: 'Jumping Jack', sets: 3, reps: '45 sn' }, { name: 'Incline Push-Up', sets: 3, reps: '12' }, { name: 'Glute Bridge', sets: 3, reps: '15' }, { name: 'Mountain Climber', sets: 3, reps: '30 sn' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Bulgarian Split Squat', sets: 4, reps: '8/8' }, { name: 'Decline Push-Up', sets: 4, reps: '8-10' }, { name: 'Pull-Up (bar varsa)', sets: 4, reps: '6-8' }, { name: 'Plank', sets: 3, reps: '45 sn' }],
        [{ name: 'Jump Squat', sets: 4, reps: '10' }, { name: 'Bench Dip', sets: 4, reps: '10-12' }, { name: 'Walking Lunge', sets: 4, reps: '12/12' }, { name: 'Hanging Knee Raise', sets: 3, reps: '10' }],
        [{ name: 'Sprint Intervals', sets: 6, reps: '20 sn' }, { name: 'Push-Up', sets: 4, reps: '12' }, { name: 'Step-Up', sets: 4, reps: '12/12' }, { name: 'Side Plank', sets: 3, reps: '30 sn' }]
      ]
    },
    normal: {
      'Genel Fitness': [
        [{ name: 'Squat', sets: 3, reps: '15' }, { name: 'Push-Up', sets: 3, reps: '12' }, { name: 'Walking Lunge', sets: 3, reps: '12/12' }, { name: 'Tempolu Yuruyus', sets: 1, reps: '25 dk' }],
        [{ name: 'Step-Up', sets: 3, reps: '12/12' }, { name: 'Bench Dip', sets: 3, reps: '12' }, { name: 'Plank', sets: 3, reps: '40 sn' }, { name: 'Jog', sets: 1, reps: '15 dk' }],
        [{ name: 'Jumping Jack', sets: 3, reps: '60 sn' }, { name: 'Incline Push-Up', sets: 3, reps: '15' }, { name: 'Reverse Lunge', sets: 3, reps: '12/12' }, { name: 'Mountain Climber', sets: 3, reps: '40 sn' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Pistol Squat (destekli)', sets: 4, reps: '6/6' }, { name: 'Decline Push-Up', sets: 4, reps: '10' }, { name: 'Pull-Up', sets: 4, reps: '6-10' }, { name: 'Plank Reach', sets: 3, reps: '16' }],
        [{ name: 'Jump Lunge', sets: 4, reps: '10/10' }, { name: 'Bench Dip', sets: 4, reps: '12' }, { name: 'Sprint Intervals', sets: 8, reps: '20 sn' }, { name: 'Hollow Hold', sets: 3, reps: '30 sn' }],
        [{ name: 'Step-Up', sets: 4, reps: '12/12' }, { name: 'Diamond Push-Up', sets: 4, reps: '8-10' }, { name: 'Broad Jump', sets: 4, reps: '8' }, { name: 'Leg Raise', sets: 3, reps: '12' }]
      ]
    },
    kilolu: {
      'Genel Fitness': [
        [{ name: 'Yuruyus', sets: 1, reps: '25 dk' }, { name: 'Destekli Squat', sets: 3, reps: '12' }, { name: 'Wall Push-Up', sets: 3, reps: '12-15' }, { name: 'Plank', sets: 3, reps: '20 sn' }],
        [{ name: 'Step Touch', sets: 3, reps: '60 sn' }, { name: 'Bench Incline Push-Up', sets: 3, reps: '10-12' }, { name: 'Lunge', sets: 3, reps: '8/8' }, { name: 'Nefes Egzersizi', sets: 1, reps: '5 dk' }],
        [{ name: 'Yavas Jog/Yuruyus', sets: 1, reps: '20 dk' }, { name: 'Chair Squat', sets: 3, reps: '12' }, { name: 'Glute Bridge', sets: 3, reps: '12' }, { name: 'Bird Dog', sets: 3, reps: '10/10' }]
      ],
      'Kas Kazanimi': [
        [{ name: 'Step-Up', sets: 4, reps: '10/10' }, { name: 'Incline Push-Up', sets: 4, reps: '10-12' }, { name: 'Walking Lunge', sets: 4, reps: '8/8' }, { name: 'Plank', sets: 3, reps: '25 sn' }],
        [{ name: 'Chair Squat', sets: 4, reps: '12' }, { name: 'Bench Dip', sets: 4, reps: '8-10' }, { name: 'Hill Walk', sets: 4, reps: '4 dk' }, { name: 'Dead Bug', sets: 3, reps: '10/10' }],
        [{ name: 'Tempo Squat', sets: 4, reps: '10' }, { name: 'Wall Push-Up', sets: 4, reps: '12-15' }, { name: 'Step-Up', sets: 4, reps: '10/10' }, { name: 'Farmer Walk', sets: 3, reps: '30 sn' }]
      ]
    }
  }
};

const normalizeLocation = (location) => {
  if (location === 'Spor Salonu') return 'Spor Salonu';
  if (location === 'Açık Alan' || location === 'Acik Alan') return 'Açık Alan';
  return 'Ev';
};

const getBmiCategory = (heightCm, weightKg) => {
  if (!heightCm || !weightKg) return 'normal';
  const h = Number(heightCm) / 100;
  const bmi = Number(weightKg) / (h * h);
  if (bmi < 18.5) return 'zayif';
  if (bmi < 25) return 'normal';
  return 'kilolu';
};

async function ensureProgramExerciseDayColumns() {
  try {
    await pool.execute('ALTER TABLE program_exercises ADD COLUMN day_no INT NULL');
  } catch (e) {
    if (!String(e.message).toLowerCase().includes('duplicate column')) {
      throw e;
    }
  }

  try {
    await pool.execute('ALTER TABLE program_exercises ADD COLUMN week_no INT NULL');
  } catch (e) {
    if (!String(e.message).toLowerCase().includes('duplicate column')) {
      throw e;
    }
  }
}

const buildProgramTemplate = ({ location, bmiCategory, weeklyDays }) => {
  const goalKey = 'Genel Fitness';
  const locationKey = normalizeLocation(location);
  const source = PROGRAM_LIBRARY[locationKey]?.[bmiCategory]?.[goalKey] || PROGRAM_LIBRARY.Ev.normal['Genel Fitness'];

  const dayCount = Math.min(Math.max(Number(weeklyDays) || 3, 2), 6);
  const days = [];

  for (let i = 0; i < dayCount; i++) {
    const templateDay = source[i % source.length];
    days.push({
      day: i + 1,
      exercises: templateDay
    });
  }

  return {
    program_name: `${goalKey} Programi (${locationKey} - ${bmiCategory.toUpperCase()})`,
    weeks: [{ week: 1, days }]
  };
};

const PREMIUM_GOALS = ['Kas Kazanımı', 'Güç Artışı', 'Yağ Kaybı', 'Genel Fitness', 'Dayanıklılık', 'Esneklik'];

const sanitizePremiumGoal = (goal) => {
  if (PREMIUM_GOALS.includes(goal)) return goal;
  const asciiGoalMap = {
    'Kas Kazanimi': 'Kas Kazanımı',
    'Guc Artisi': 'Güç Artışı',
    'Yag Kaybi': 'Yağ Kaybı',
    Dayaniklilik: 'Dayanıklılık'
  };
  if (asciiGoalMap[goal]) return asciiGoalMap[goal];
  return 'Genel Fitness';
};

const buildPremiumFallbackProgram = ({ user, goal }) => {
  const bmiCategory = getBmiCategory(user.height_cm, user.weight_kg);
  const fallback = buildProgramTemplate({
    location: user.training_location,
    bmiCategory,
    weeklyDays: user.weekly_training_days
  });

  return {
    ...fallback,
    program_name: `${goal} Premium Programi (${normalizeLocation(user.training_location)} - ${bmiCategory.toUpperCase()})`,
    goal
  };
};

const withTimeout = (promise, ms, message) => Promise.race([
  promise,
  new Promise((_, reject) => setTimeout(() => reject(new Error(message)), ms))
]);

async function createPremiumProgramWithAI({ user, goal }) {
  const location = user.training_location || 'Belirtilmemiş';
  const bmiCategory = getBmiCategory(user.height_cm, user.weight_kg);
  const bmiLabel = bmiCategory === 'zayif' ? 'zayıf' : (bmiCategory === 'kilolu' ? 'kilolu' : 'normal');
  const safeGoal = sanitizePremiumGoal(goal);
  const weeklyDays = Math.min(Math.max(Number(user.weekly_training_days) || 3, 2), 6);

  const systemPrompt = 'Sen profesyonel bir fitness antrenorusun. Sadece gecerli JSON don. JSON disi hicbir sey yazma.';
  const userPrompt = `
Kullanici bilgileri:
- Boy: ${user.height_cm || '-'} cm
- Kilo: ${user.weight_kg || '-'} kg
- Yas: ${user.age || '-'}
- Deneyim: ${user.experience_level || 'Orta'}
- Antrenman yeri: ${location}
- BMI durumu: ${bmiLabel}
- Haftalik antrenman gunu: ${weeklyDays}
- Hedef kategori: ${safeGoal}

Tam olarak ${weeklyDays} gunluk bir program yaz ve gunleri 1'den ${weeklyDays}'e kadar sirali ver.
JSON formati:
{
  "program_name": "Program adi",
  "days": [
    {
      "day": 1,
      "title": "Gun 1 baslik",
      "exercises": [
        { "exercise_name": "Ad", "sets": 3, "reps": "8-12", "notes": "Kisa not" }
      ]
    }
  ]
}
Her gunde en az 4 egzersiz olsun.
`;

  const completion = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    temperature: 0.5,
    max_tokens: 1800
  });

  let raw = completion.choices?.[0]?.message?.content?.trim() || '{}';
  if (raw.startsWith('```json')) raw = raw.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  if (raw.startsWith('```')) raw = raw.replace(/^```\s*/, '').replace(/\s*```$/, '');

  const parsed = JSON.parse(raw);
  const aiDays = Array.isArray(parsed.days) ? parsed.days : [];
  const normalizedDays = Array.from({ length: weeklyDays }, (_, idx) => idx + 1).map((dayNo) => {
    const found = Array.isArray(parsed.days) ? parsed.days.find((d) => Number(d.day) === dayNo) : null;
    let exercises = Array.isArray(found?.exercises) ? found.exercises : [];

    // If AI missed a day, copy from an existing day to keep requested weekly frequency.
    if (exercises.length === 0 && aiDays.length > 0) {
      const fallbackDay = aiDays[(dayNo - 1) % aiDays.length];
      exercises = Array.isArray(fallbackDay?.exercises) ? fallbackDay.exercises : [];
    }

    return {
      day: dayNo,
      title: found?.title || `${dayNo}. Gun`,
      exercises: exercises
        .filter((e) => e && e.exercise_name)
        .map((e) => ({
          name: String(e.exercise_name).trim(),
          sets: Number(e.sets) || 3,
          reps: String(e.reps || '8-12').trim(),
          notes: String(e.notes || '').trim()
        }))
    };
  });

  return {
    program_name: parsed.program_name || `${safeGoal} Premium Program`,
    goal: safeGoal,
    weeks: [{ week: 1, days: normalizedDays }]
  };
}

// Create workout program with static templates (no OpenAI)
router.post('/create', authenticateToken, async (req, res) => {
  try {
    await ensureProgramExerciseDayColumns();

    const [users] = await pool.execute(
      'SELECT * FROM users WHERE id = ?',
      [req.user.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    const isPremium = Number(user.is_premium) === 1;
    let goal = 'Genel Fitness';
    let programData;

    if (isPremium) {
      goal = sanitizePremiumGoal(req.body?.goal);

      try {
        programData = process.env.OPENAI_API_KEY
          ? await withTimeout(createPremiumProgramWithAI({ user, goal }), 8000, 'AI program generation timed out')
          : buildPremiumFallbackProgram({ user, goal });
      } catch (aiError) {
        console.warn('Premium AI program fallback used:', aiError.message);
        programData = buildPremiumFallbackProgram({ user, goal });
      }
    } else {
      const bmiCategory = getBmiCategory(user.height_cm, user.weight_kg);
      programData = buildProgramTemplate({
        location: user.training_location,
        bmiCategory,
        weeklyDays: user.weekly_training_days
      });
    }

    const [programResult] = await pool.execute(
      'INSERT INTO workout_programs (user_id, program_name, goal, created_at) VALUES (?, ?, ?, NOW())',
      [req.user.userId, programData.program_name.substring(0, 200), goal.substring(0, 100)]
    );

    const programId = programResult.insertId;
    let exerciseCount = 0;

    for (const week of programData.weeks) {
      for (const day of week.days) {
        for (const exercise of day.exercises) {
          const exerciseName = exercise.name || exercise.exercise_name;
          if (!exerciseName) continue;

          const [exerciseRows] = await pool.execute(
            'SELECT id FROM exercises WHERE name = ? LIMIT 1',
            [exerciseName]
          );

          let exerciseId;
          if (exerciseRows.length > 0) {
            exerciseId = exerciseRows[0].id;
          } else {
            const [newExercise] = await pool.execute(
              'INSERT INTO exercises (name, muscle_group, description) VALUES (?, ?, ?)',
              [exerciseName, goal, exercise.notes || `${day.day}. gun egzersizi - ${normalizeLocation(user.training_location)}`]
            );
            exerciseId = newExercise.insertId;
          }

          await pool.execute(
            'INSERT INTO program_exercises (program_id, exercise_id, set_count, rep_count, day_no, week_no) VALUES (?, ?, ?, ?, ?, ?)',
            [
              programId,
              exerciseId,
              exercise.sets || 3,
              String(exercise.reps || '10').substring(0, 50),
              Number(day.day) || null,
              Number(week.week) || 1
            ]
          );
          exerciseCount++;
        }
      }
    }

    res.json({
      message: 'Workout program created successfully',
      program: {
        id: programId,
        exercise_count: exerciseCount,
        ...programData
      }
    });
  } catch (error) {
    console.error('Create program error:', error);
    res.status(500).json({
      error: 'Internal server error',
      details: error.message
    });
  }
});

// Get user's workout programs
router.get('/my-programs', authenticateToken, async (req, res) => {
  try {
    const [programs] = await pool.execute(
      `SELECT wp.*, 
        (SELECT COUNT(*) FROM program_exercises WHERE program_id = wp.id) as exercise_count
       FROM workout_programs wp 
       WHERE wp.user_id = ? 
       ORDER BY wp.created_at DESC`,
      [req.user.userId]
    );

    res.json(programs);
  } catch (error) {
    console.error('Get programs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get program details
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const [programs] = await pool.execute(
      'SELECT * FROM workout_programs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (programs.length === 0) {
      return res.status(404).json({ error: 'Program not found' });
    }

    const [exercises] = await pool.execute(
      `SELECT pe.*, e.name as exercise_name, e.muscle_group, e.description 
       FROM program_exercises pe 
       JOIN exercises e ON pe.exercise_id = e.id 
       WHERE pe.program_id = ?
       ORDER BY COALESCE(pe.week_no, 1), COALESCE(pe.day_no, 99), pe.id`,
      [req.params.id]
    );

    const dayMap = {};
    for (const ex of exercises) {
      const dayNo = Number(ex.day_no) || 1;
      if (!dayMap[dayNo]) {
        dayMap[dayNo] = { day: dayNo, exercises: [] };
      }
      dayMap[dayNo].exercises.push(ex);
    }
    const dayList = Object.values(dayMap).sort((a, b) => a.day - b.day);

    res.json({
      ...programs[0],
      exercises,
      day_list: dayList
    });
  } catch (error) {
    console.error('Get program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete program
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    // Check if program belongs to user
    const [programs] = await pool.execute(
      'SELECT id FROM workout_programs WHERE id = ? AND user_id = ?',
      [req.params.id, req.user.userId]
    );

    if (programs.length === 0) {
      return res.status(404).json({ error: 'Program not found' });
    }

    // Delete program exercises first (foreign key constraint)
    await pool.execute(
      'DELETE FROM program_exercises WHERE program_id = ?',
      [req.params.id]
    );

    // Delete program
    await pool.execute(
      'DELETE FROM workout_programs WHERE id = ?',
      [req.params.id]
    );

    res.json({ message: 'Program deleted successfully' });
  } catch (error) {
    console.error('Delete program error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;

