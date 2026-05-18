import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './HomePage.css';

const HomePage = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const handleStandardPackage = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/register');
    }
  };

  const handlePremiumPackage = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/premium/register');
    }
  };

  return (
    <div className="homepage">
      <div className="homepage-container">
        {/* Header */}
        <header className="homepage-header">
          <img src="/adaptai-logo.png" alt="AdaptAI logo" className="homepage-logo" />
          <p className="app-subtitle">AI Destekli Kişisel Antrenman</p>
        </header>

        {/* Package Selection */}
        <div className="packages-container">
          {/* Standard Package */}
          <div className="package-card standard-package">
            <div className="package-header">
              <h2>STANDART PAKET</h2>
              <div className="package-badge">Aktif</div>
            </div>
            <div className="package-content">
              <ul className="package-features">
                <li>✓ Kişisel Profil Oluşturma</li>
                <li>✓ Fiziksel Veri Girişi</li>
                <li>✓ Default Antrenman Programı</li>
                <li>✓ 1 Tane Vücut Analiz Hakkı</li>
              </ul>
            </div>
            <button
              className="package-button standard-button"
              onClick={handleStandardPackage}
            >
              {isAuthenticated ? 'Giriş Yap' : 'Kaydol'}
            </button>
          </div>

          {/* Premium Package */}
          <div className="package-card premium-package">
            <div className="package-header">
              <h2>PREMIUM PAKET</h2>
              <div className="package-badge">Aktif</div>
            </div>
            <div className="package-content">
              <ul className="package-features">
                <li>• Kişisel Detaylı Profil Oluşturma</li>
                <li>• Sınırsız Vücut Analizi</li>
                <li>• AI Antrenman Programı</li>
                <li>• Gelişmiş Analiz</li>
                <li>• Beslenme Takibi</li>
                <li>• Video Rehberler</li>
                <li>• Öncelikli Destek</li>
              </ul>
            </div>
            <button
              className="package-button premium-button"
              onClick={handlePremiumPackage}
            >
              {isAuthenticated ? 'Giriş Yap' : 'Premium Kaydol (₺5)'}
            </button>
          </div>
        </div>

        {/* Footer */}
        <footer className="homepage-footer">
          <p>Yapay zeka destekli kişiselleştirilmiş antrenman programları</p>
        </footer>
      </div>
    </div>
  );
};

export default HomePage;

