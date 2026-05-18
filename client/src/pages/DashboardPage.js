import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navigation from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import './DashboardPage.css';

const DashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const isExpert = Number(user?.is_expert) === 1;

  useEffect(() => {
    fetchData();
  }, [isExpert]);

  const fetchData = async () => {
    try {
      const requests = [axios.get('/api/users/profile')];
      if (!isExpert) {
        requests.push(axios.get('/api/programs/my-programs'));
      }
      const [profileRes, programsRes] = await Promise.all(requests);
      setProfile(profileRes.data);
      setPrograms(Array.isArray(programsRes?.data) ? programsRes.data : []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProgram = () => {
    navigate('/programs');
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner">Yükleniyor...</div>
      </div>
    );
  }

  const isProfileComplete = profile && profile.height_cm && profile.weight_kg && profile.age;
  const isPremium = Number(profile?.is_premium) === 1;
  const bmi = (profile?.height_cm && profile?.weight_kg)
    ? (Number(profile.weight_kg) / Math.pow(Number(profile.height_cm) / 100, 2)).toFixed(1)
    : null;

  if (isExpert) {
    return (
      <div className="dashboard-page">
        <Navigation />
        <div className="dashboard-container">
          <div className="dashboard-header">
            <h1>Hos Geldin Hoca, {profile?.name || 'Uzman'}!</h1>
            <p>Buradan sadece kullanici mesajlarini takip edip cevaplayacaksin.</p>
          </div>
          <div className="dashboard-grid">
            <div className="dashboard-card">
              <h2>Mesajlarim</h2>
              <p>Kullanicilarin Uzmana Sor mesajlari bu bolumde listelenir.</p>
              <button onClick={() => navigate('/uzmana-sor')} className="create-button">
                Mesaj Kutusunu Ac
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`dashboard-page ${isPremium ? 'dashboard-page-premium' : ''}`}>
      <Navigation />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1>Hoş Geldiniz, {profile?.name || 'Kullanıcı'}!</h1>
          <p>AI destekli antrenman programınızı oluşturun</p>
        </div>

        {!isProfileComplete && (
          <div className="alert-box">
            <p>⚠️ Profil bilgilerinizi tamamlayın</p>
            <button onClick={() => navigate('/profile')} className="alert-button">
              Profili Tamamla
            </button>
          </div>
        )}

        <div className="dashboard-grid">
          <div className="dashboard-card">
            <h2>Antrenman Programı</h2>
            {programs.length > 0 ? (
              <div className="program-list">
                {programs.slice(0, 3).map(program => (
                  <div key={program.id} className="program-item">
                    <h3>{program.program_name}</h3>
                    <p>Hedef: {program.goal || 'Genel Fitness'}</p>
                    <button
                      onClick={() => navigate(`/programs/${program.id}`)}
                      className="view-button"
                    >
                      Detayları Gör
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <p>Henüz antrenman programınız yok</p>
                <button onClick={handleCreateProgram} className="create-button">
                  Program Oluştur
                </button>
              </div>
            )}
          </div>

          <div className="dashboard-card">
            <h2>Hızlı İşlemler</h2>
            <div className="quick-actions">
              <button
                onClick={() => navigate('/programs')}
                className="action-button"
              >
                Yeni Program Oluştur
              </button>
              <button
                onClick={() => navigate('/workout-log')}
                className="action-button"
              >
                Antrenman Kaydet
              </button>
            </div>
          </div>

          {profile && (
            <div className="dashboard-card">
              <h2>Profil Özeti</h2>
              <div className="profile-summary">
                <div className="summary-item">
                  <span className="label">Boy:</span>
                  <span className="value">{profile.height_cm || '-'} cm</span>
                </div>
                <div className="summary-item">
                  <span className="label">Kilo:</span>
                  <span className="value">{profile.weight_kg || '-'} kg</span>
                </div>
                <div className="summary-item">
                  <span className="label">Yaş:</span>
                  <span className="value">{profile.age || '-'}</span>
                </div>
                {isPremium ? (
                  <>
                    <div className="summary-item">
                      <span className="label">Deneyim:</span>
                      <span className="value">{profile.experience_level || '-'}</span>
                    </div>
                    <div className="summary-item">
                      <span className="label">Haftalık Gün:</span>
                      <span className="value">{profile.weekly_training_days || '-'} gün</span>
                    </div>
                  </>
                ) : (
                  <div className="summary-item">
                    <span className="label">BMI İndeksi:</span>
                    <span className="value">{bmi || '-'}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;

