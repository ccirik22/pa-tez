import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import './AuthPage.css';

const PremiumSuccessPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status] = useState('Odeme basarili, kayit ekranina yonlendiriliyor...');
  const [error, setError] = useState('');

  useEffect(() => {
    const paymentIntentId = searchParams.get('payment_intent');
    if (!paymentIntentId) {
      setError('payment_intent bulunamadi.');
      return;
    }
    setTimeout(() => {
      navigate(`/premium/register/details?payment_intent_id=${encodeURIComponent(paymentIntentId)}`, { replace: true });
    }, 700);
  }, [searchParams, navigate]);

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ maxWidth: 560 }}>
        <img src="/adaptai-logo.png" alt="AdaptAI logo" className="auth-logo" />
        <h1 className="auth-title">PREMIUM</h1>
        {!error ? (
          <div style={{ color: '#00ffff', textAlign: 'center', fontSize: 18 }}>{status}</div>
        ) : (
          <div className="error-message">{error}</div>
        )}
      </div>
    </div>
  );
};

export default PremiumSuccessPage;
