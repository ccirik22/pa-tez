import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import './ProfilePage.css';

const ProfilePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [formData, setFormData] = useState({
    name: '',
    gender: '',
    height_cm: '',
    weight_kg: '',
    age: '',
    experience_level: '',
    weekly_training_days: '',
    training_location: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await axios.get('/api/users/profile');
      const profile = response.data;
      setFormData({
        name: profile.name || '',
        gender: profile.gender || '',
        height_cm: profile.height_cm || '',
        weight_kg: profile.weight_kg || '',
        age: profile.age || '',
        experience_level: profile.experience_level || '',
        weekly_training_days: profile.weekly_training_days || '',
        training_location: profile.training_location || ''
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    setMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      // Prepare data - convert empty strings to null for numbers
      const submitData = {
        name: formData.name || null,
        gender: formData.gender === '' ? null : formData.gender,
        height_cm: formData.height_cm === '' ? null : (formData.height_cm ? Number(formData.height_cm) : null),
        weight_kg: formData.weight_kg === '' ? null : (formData.weight_kg ? Number(formData.weight_kg) : null),
        age: formData.age === '' ? null : (formData.age ? Number(formData.age) : null),
        experience_level: isPremium ? (formData.experience_level === '' ? null : formData.experience_level) : null,
        weekly_training_days: isPremium ? (formData.weekly_training_days === '' ? null : (formData.weekly_training_days ? Number(formData.weekly_training_days) : null)) : null,
        training_location: isPremium ? (formData.training_location === '' ? null : formData.training_location) : null
      };

      console.log('Submitting data:', submitData);

      await axios.put('/api/users/profile', submitData);
      setMessage('Profil başarıyla güncellendi!');
      setTimeout(() => {
        navigate('/dashboard');
      }, 1500);
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.response?.data?.details || 'Güncelleme sırasında bir hata oluştu';
      setMessage(errorMessage);
      console.error('Error updating profile:', error.response?.data || error);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="profile-page">
      <div className="page-container">
        <h1 className="page-title">PROFİL OLUŞTUR</h1>
        <p className="page-subtitle">Antrenman programınızın kişiselleştirilmesi için bilgilerinizi girin</p>

        <form onSubmit={handleSubmit} className="profile-form">
          {message && (
            <div className={`message ${message.includes('başarıyla') ? 'success' : 'error'}`}>
              {message}
            </div>
          )}

          <div className="form-row">
            <div className="form-group">
              <label>Ad Soyad *</label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label>Cinsiyet</label>
              <select name="gender" value={formData.gender} onChange={handleChange}>
                <option value="">Seçiniz</option>
                <option value="Erkek">Erkek</option>
                <option value="Kadın">Kadın</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Boy (cm)</label>
              <input
                type="number"
                name="height_cm"
                value={formData.height_cm}
                onChange={handleChange}
                min="100"
                max="250"
              />
            </div>

            <div className="form-group">
              <label>Kilo (kg)</label>
              <input
                type="number"
                name="weight_kg"
                value={formData.weight_kg}
                onChange={handleChange}
                min="30"
                max="300"
                step="0.1"
              />
            </div>

            <div className="form-group">
              <label>Yaş</label>
              <input
                type="number"
                name="age"
                value={formData.age}
                onChange={handleChange}
                min="10"
                max="100"
              />
            </div>
          </div>

          {isPremium && (
            <div className="form-row">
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
          )}

          <div className="form-actions">
            <button type="submit" className="submit-button" disabled={saving}>
              {saving ? 'Kaydediliyor...' : 'Kaydet ve Devam Et'}
            </button>
            <button type="button" className="skip-button" onClick={() => navigate('/dashboard')}>
              Şimdilik Atla
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfilePage;

