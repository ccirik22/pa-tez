import React, { useState } from 'react';
import axios from 'axios';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './ProfilePage.css';

const PremiumRegisterPage = () => {
  const { completeAuth } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paymentIntentId = searchParams.get('payment_intent_id');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    gender: '',
    height_cm: '',
    weight_kg: '',
    age: '',
    experience_level: '',
    weekly_training_days: '',
    training_location: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Şifreler eşleşmiyor');
      return;
    }
    if (formData.password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır');
      return;
    }

    setLoading(true);
    try {
      await axios.get(`/api/auth/premium/verify-session?payment_intent_id=${encodeURIComponent(paymentIntentId || '')}`);

      const payload = {
        ...formData,
        payment_intent_id: paymentIntentId,
        height_cm: formData.height_cm ? Number(formData.height_cm) : null,
        weight_kg: formData.weight_kg ? Number(formData.weight_kg) : null,
        age: formData.age ? Number(formData.age) : null,
        weekly_training_days: formData.weekly_training_days ? Number(formData.weekly_training_days) : null
      };
      const res = await axios.post('/api/auth/premium/register-after-payment', payload);
      if (res.data?.token && res.data?.user) {
        completeAuth(res.data.token, res.data.user);
        navigate('/dashboard');
      } else {
        setError('Premium kayit tamamlanamadi');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Premium kayit baslatilamadi');
    } finally {
      setLoading(false);
    }
  };

  if (!paymentIntentId) {
    return <Navigate to="/premium/register" replace />;
  }

  return (
    <div className="profile-page premium-register-page">
      <div className="page-container">
        <img
          src="/adaptai-logo.png"
          alt="AdaptAI logo"
          style={{ width: 120, height: 120, borderRadius: 14, display: 'block', margin: '0 auto 14px auto', boxShadow: '0 0 22px rgba(0,255,255,0.35)' }}
        />
        <div className="premium-form-card">
          <div className="premium-steps">
            <div className="premium-step premium-step-done">1. Odeme</div>
            <div className="premium-step premium-step-active">2. Bilgiler</div>
          </div>

          <div className="premium-badge">Odeme dogrulandi</div>
        </div>

        <h1 className="page-title">PREMIUM KAYIT</h1>
        <p className="page-subtitle">Odeme tamamlandi. Simdi premium hesap bilgilerini doldurun.</p>

        <form onSubmit={handleSubmit} className="profile-form">
          {error && <div className="message error">{error}</div>}

          <div className="form-row">
            <div className="form-group">
              <label>Ad Soyad *</label>
              <input type="text" name="name" value={formData.name} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>E-posta *</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Şifre *</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label>Şifre Tekrar *</label>
              <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Cinsiyet</label>
              <select name="gender" value={formData.gender} onChange={handleChange}>
                <option value="">Seçiniz</option>
                <option value="Erkek">Erkek</option>
                <option value="Kadın">Kadın</option>
              </select>
            </div>
            <div className="form-group">
              <label>Boy (cm)</label>
              <input type="number" name="height_cm" value={formData.height_cm} onChange={handleChange} min="100" max="250" />
            </div>
            <div className="form-group">
              <label>Kilo (kg)</label>
              <input type="number" name="weight_kg" value={formData.weight_kg} onChange={handleChange} min="30" max="300" step="0.1" />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Yaş</label>
              <input type="number" name="age" value={formData.age} onChange={handleChange} min="10" max="100" />
            </div>
            <div className="form-group">
              <label>Deneyim Seviyesi</label>
              <select name="experience_level" value={formData.experience_level} onChange={handleChange}>
                <option value="">Seçiniz</option>
                <option value="Başlangıç">Başlangıç</option>
                <option value="Orta">Orta</option>
                <option value="İleri">İleri</option>
                <option value="Profesyonel">Profesyonel</option>
              </select>
            </div>
            <div className="form-group">
              <label>Haftalık Antrenman Günü</label>
              <select name="weekly_training_days" value={formData.weekly_training_days} onChange={handleChange}>
                <option value="">Seçiniz</option>
                <option value="2">2 Gün</option>
                <option value="3">3 Gün</option>
                <option value="4">4 Gün</option>
                <option value="5">5 Gün</option>
                <option value="6">6 Gün</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Antrenman Yeri</label>
              <select name="training_location" value={formData.training_location} onChange={handleChange}>
                <option value="">Seçiniz</option>
                <option value="Ev">Ev</option>
                <option value="Spor Salonu">Spor Salonu</option>
                <option value="Açık Alan">Açık Alan</option>
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="submit" className="submit-button" disabled={loading}>
              {loading ? 'Kaydediliyor...' : 'Premium Hesabimi Olustur'}
            </button>
          </div>

          <p className="auth-link" style={{ textAlign: 'center', marginTop: 16 }}>
            Standart paket için <Link to="/register">buradan kayıt ol</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default PremiumRegisterPage;
