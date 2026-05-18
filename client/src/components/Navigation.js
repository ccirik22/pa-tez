import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navigation.css';

const Navigation = () => {
  const { logout, user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isExpert = Number(user?.is_expert) === 1;

  const isActive = (path) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navigation">
      <div className="nav-container">
        <Link to="/dashboard" className="nav-logo">
          <img src="/adaptai-logo.png" alt="AdaptAI" className="nav-logo-image" />
          <span>AdaptAI</span>
        </Link>
        
        <div className="nav-links">
          <Link
            to="/dashboard"
            className={`nav-link ${isActive('/dashboard') ? 'active' : ''}`}
          >
            Dashboard
          </Link>
          {isExpert ? (
            <Link
              to="/uzmana-sor"
              className={`nav-link ${isActive('/uzmana-sor') ? 'active' : ''}`}
            >
              Mesajlarim
            </Link>
          ) : (
            <>
              <Link
                to="/programs"
                className={`nav-link ${isActive('/programs') ? 'active' : ''}`}
              >
                Programlar
              </Link>
              <Link
                to="/workout-log"
                className={`nav-link ${isActive('/workout-log') ? 'active' : ''}`}
              >
                Antrenman Kayıtları
              </Link>
              <Link
                to="/body-analysis"
                className={`nav-link ${isActive('/body-analysis') ? 'active' : ''}`}
              >
                Vücut Analizi
              </Link>
              {Number(user?.is_premium) === 1 && (
                <>
                  <Link
                    to="/exercise-library"
                    className={`nav-link ${isActive('/exercise-library') ? 'active' : ''}`}
                  >
                    Hareket Kutuphanesi
                  </Link>
                  <Link
                    to="/nutrition"
                    className={`nav-link ${isActive('/nutrition') ? 'active' : ''}`}
                  >
                    Beslenme
                  </Link>
                  <Link
                    to="/uzmana-sor"
                    className={`nav-link ${isActive('/uzmana-sor') ? 'active' : ''}`}
                  >
                    Uzmana Sor
                  </Link>
                </>
              )}
              <Link
                to="/profile"
                className={`nav-link ${isActive('/profile') ? 'active' : ''}`}
              >
                Profil
              </Link>
            </>
          )}
        </div>

        <div className="nav-user">
          <span className="user-name">{user?.name}</span>
          <button onClick={handleLogout} className="logout-button">
            Çıkış
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;

