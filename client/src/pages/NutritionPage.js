import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navigation from '../components/Navigation';
import './NutritionPage.css';

const NutritionPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [overview, setOverview] = useState(null);
  const [today, setToday] = useState({ calories: 0, water_ml: 0 });
  const [inputCalories, setInputCalories] = useState('');
  const [inputWater, setInputWater] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [mealPlan, setMealPlan] = useState(null);
  const [loadingMealPlan, setLoadingMealPlan] = useState(false);
  const [mealPlanError, setMealPlanError] = useState(null);
  const isPremium = Number(user?.is_premium) === 1;

  useEffect(() => {
    if (!isPremium) {
      setLoading(false);
      return;
    }
    fetchData();
  }, [isPremium]);

  if (!isPremium) {
    return (
      <div className="nutrition-page">
        <Navigation />
        <div className="nutrition-container">
          <h1>Beslenme</h1>
          <div className="nutrition-card">
            <h2>Premium Ozelligi</h2>
            <p className="page-description">
              Beslenme takibi ve AI yemek plani sadece premium uyeler icindir.
            </p>
            <button className="generate-meal-plan-button" onClick={() => navigate('/premium/register')}>
              Premiuma Gec
            </button>
          </div>
        </div>
      </div>
    );
  }

  const fetchData = async () => {
    setLoading(true);
    try {
      const overviewRes = await axios.get('/api/nutrition/overview');
      setOverview(overviewRes.data);
    } catch (error) {
      console.error('Error fetching overview:', error);
      setOverview(null);
    } finally {
      setLoading(false);
    }
    try {
      const todayRes = await axios.get('/api/nutrition/today');
      const data = todayRes.data || { calories: 0, water_ml: 0 };
      setToday(data);
      setInputCalories(String(data.calories || ''));
      setInputWater(String(data.water_ml || ''));
    } catch (error) {
      console.error('Error fetching today:', error);
      setToday({ calories: 0, water_ml: 0 });
      setInputCalories('');
      setInputWater('');
    }
  };

  const handleSaveCalories = async () => {
    const val = parseInt(inputCalories, 10) || 0;
    setSaving(true);
    try {
      await axios.put('/api/nutrition/today', {
        calories: val,
        water_ml: parseInt(inputWater, 10) || today.water_ml,
      });
      setToday((t) => ({ ...t, calories: val }));
    } catch (error) {
      console.error('Error saving calories:', error);
      alert('Kaydederken hata oluştu. Tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveWater = async () => {
    const val = parseInt(inputWater, 10) || 0;
    setSaving(true);
    try {
      await axios.put('/api/nutrition/today', {
        calories: today.calories,
        water_ml: val,
      });
      setToday((t) => ({ ...t, water_ml: val }));
    } catch (error) {
      console.error('Error saving water:', error);
      alert('Kaydederken hata oluştu. Tekrar deneyin.');
    } finally {
      setSaving(false);
    }
  };

  const fetchMealPlan = async () => {
    setMealPlanError(null);
    setLoadingMealPlan(true);
    try {
      const res = await axios.post('/api/nutrition/meal-plan');
      setMealPlan(res.data.mealPlan || []);
    } catch (error) {
      console.error('Error fetching meal plan:', error);
      setMealPlanError(error.response?.data?.error || 'Liste oluşturulamadı.');
      setMealPlan(null);
    } finally {
      setLoadingMealPlan(false);
    }
  };

  const getNutritionPlan = () => {
    if (!overview || overview.status === 'unknown') return null;
    const plans = {
      underweight: {
        title: 'Sizin için beslenme önerisi',
        items: [
          'Günde 3 ana öğün + 2–3 ara öğün ile kalori alımınızı artırın.',
          'Protein: Et, tavuk, balık, yumurta, süt ürünleri ve baklagillere her öğünde yer verin.',
          'Sağlıklı yağlar: Zeytinyağı, avokado, kuruyemiş tüketin.',
          'Karbonhidrat: Tam tahıl, patates, pirinç ile enerji ihtiyacınızı karşılayın.',
          'Ağırlık antrenmanı ile kas kütlesini destekleyin; kalori açığı oluşturmayın.',
        ],
      },
      normal: {
        title: 'Sizin için beslenme önerisi',
        items: [
          'Dengeli öğünler: Protein, karbonhidrat ve yağları her öğünde bir arada tüketin.',
          'Porsiyon kontrolü ile mevcut kilonuzu koruyun.',
          'Bol sebze ve meyve, yeterli su tüketimi.',
          'Düzenli egzersiz ile birlikte sürdürülebilir bir beslenme düzeni oluşturun.',
        ],
      },
      overweight: {
        title: 'Sizin için beslenme önerisi',
        items: [
          'Hafif kalori açığı oluşturun; hızlı değil kademeli kilo verin.',
          'Şekerli ve işlenmiş gıdaları azaltın, lifli ve protein ağırlıklı beslenin.',
          'Porsiyonları küçültün, tabağınızın yarısını sebze yapın.',
          'Düzenli yürüyüş ve egzersiz ile hareketi artırın.',
        ],
      },
      obese: {
        title: 'Sizin için beslenme önerisi',
        items: [
          'Kilo verme planı için bir diyetisyen veya hekime danışın.',
          'Dengeli, düşük kalorili ve sürdürülebilir bir beslenme programı uygulayın.',
          'Şeker, unlu ve işlenmiş gıdaları azaltın; sebze, protein ve tam tahıla ağırlık verin.',
          'Düzenli fiziksel aktivite ve yeterli uyku önemlidir.',
        ],
      },
    };
    return plans[overview.status] || null;
  };

  if (loading && overview === null) {
    return (
      <div className="nutrition-page">
        <Navigation />
        <div className="page-loading" style={{ paddingTop: 80 }}>
          <div className="loading-spinner">Beslenme verileriniz hazırlanıyor...</div>
        </div>
      </div>
    );
  }

  const recommendedCalories = overview?.recommendedCalories || 2000;
  const recommendedWater = overview?.recommendedWater || 2500;
  const caloriePercent = Math.min(100, Math.round((today.calories / recommendedCalories) * 100));
  const waterPercent = Math.min(100, Math.round((today.water_ml / recommendedWater) * 100));

  return (
    <div className="nutrition-page">
      <Navigation />
      <div className="nutrition-container">
        <h1>Beslenme</h1>
        <p className="page-description">Vücut durumunuz ve günlük kalori & su takibi</p>

        {/* Vücut durumu özeti */}
        <div className="nutrition-card body-status-card">
          <h2>Vücut Durumunuz</h2>
          {overview?.bmi != null ? (
            <>
              <div className="body-metrics">
                <span className="bmi-value">BMI: {overview.bmi}</span>
                <span className={`status-badge status-${overview.status}`}>{overview.label}</span>
              </div>
              <p className="body-message">{overview.message}</p>
            </>
          ) : (
            <p className="body-message">
              Boy ve kilo bilgilerinizi <strong>Profil</strong> sayfasından girerek bu özeti görebilirsiniz.
            </p>
          )}
        </div>

        {/* Beslenme programı / önerisi */}
        {(() => {
          const plan = getNutritionPlan();
          if (!plan) return null;
          return (
            <div className="nutrition-card nutrition-plan-card">
              <h2>{plan.title}</h2>
              <ul className="nutrition-plan-list">
                {plan.items.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          );
        })()}

        {/* Örnek günlük yemek listesi */}
        <div className="nutrition-card meal-plan-card">
          <h2>Örnek günlük yemek listesi</h2>
          <p className="card-hint">
            Profilinize göre AI ile örnek bir günlük menü (kalori değerleriyle).
          </p>
          {!mealPlan && !loadingMealPlan && (
            <button
              type="button"
              onClick={fetchMealPlan}
              className="generate-meal-plan-button"
            >
              Liste oluştur
            </button>
          )}
          {loadingMealPlan && (
            <div className="meal-plan-loading">Yemek listesi oluşturuluyor...</div>
          )}
          {mealPlanError && (
            <p className="meal-plan-error">{mealPlanError}</p>
          )}
          {mealPlan && mealPlan.length > 0 && (
            <>
              <div className="meal-plan-list">
                {mealPlan.map((meal, idx) => (
                  <div key={idx} className="meal-block">
                    <h3 className="meal-name">{meal.mealName}</h3>
                    <ul className="meal-items">
                      {(meal.items || []).map((item, i) => (
                        <li key={i}>
                          <span className="meal-food">{item.food}</span>
                          <span className="meal-calories">{item.calories} kcal</span>
                        </li>
                      ))}
                    </ul>
                    <p className="meal-total">
                      Öğün toplamı: <strong>{meal.totalCalories || 0} kcal</strong>
                    </p>
                  </div>
                ))}
              </div>
              <p className="meal-plan-total-hint">
                Günlük hedef: <strong>{recommendedCalories} kcal</strong> civarı
              </p>
              <button
                type="button"
                onClick={fetchMealPlan}
                className="generate-meal-plan-button secondary"
              >
                Yeniden oluştur
              </button>
            </>
          )}
        </div>

        {/* Günlük kalori */}
        <div className="nutrition-card">
          <h2>Günlük Kalori</h2>
          <p className="card-hint">Hedef: <strong>{recommendedCalories}</strong> kcal</p>
          <div className="bar-row">
            <input
              type="number"
              min="0"
              placeholder="Aldığınız kalori"
              value={inputCalories}
              onChange={(e) => setInputCalories(e.target.value)}
              onBlur={handleSaveCalories}
              className="nutrition-input"
            />
            <button
              type="button"
              onClick={handleSaveCalories}
              disabled={saving}
              className="save-mini-button"
            >
              Kaydet
            </button>
          </div>
          <div className="bar-container">
            <div
              className="bar-fill calorie-bar"
              style={{ width: `${caloriePercent}%` }}
            />
          </div>
          <p className="bar-label">{today.calories} / {recommendedCalories} kcal</p>
        </div>

        {/* Günlük su */}
        <div className="nutrition-card">
          <h2>Günlük Su Tüketimi</h2>
          <p className="card-hint">Önerilen (kilonuza göre): <strong>{recommendedWater} ml</strong></p>
          <div className="bar-row">
            <input
              type="number"
              min="0"
              placeholder="İçtiğiniz su (ml)"
              value={inputWater}
              onChange={(e) => setInputWater(e.target.value)}
              onBlur={handleSaveWater}
              className="nutrition-input"
            />
            <button
              type="button"
              onClick={handleSaveWater}
              disabled={saving}
              className="save-mini-button"
            >
              Kaydet
            </button>
          </div>
          <div className="bar-container">
            <div
              className="bar-fill water-bar"
              style={{ width: `${waterPercent}%` }}
            />
          </div>
          <p className="bar-label">{today.water_ml} / {recommendedWater} ml</p>
        </div>
      </div>
    </div>
  );
};

export default NutritionPage;
