import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { Link, useSearchParams } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import PremiumStripeElements from '../components/PremiumStripeElements';
import './PremiumCheckoutPage.css';

const stripePromise = process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY)
  : null;

const PremiumCheckoutPage = () => {
  const [searchParams] = useSearchParams();
  const canceled = searchParams.get('canceled') === '1';
  const [clientSecret, setClientSecret] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const sessionRequested = useRef(false);

  useEffect(() => {
    if (sessionRequested.current) {
      return;
    }
    sessionRequested.current = true;

    const createSession = async () => {
      try {
        const res = await axios.post('/api/auth/premium/create-checkout-session');
        if (!res.data?.clientSecret) {
          throw new Error('client secret missing');
        }
        setClientSecret(res.data.clientSecret);
        setPaymentIntentId(res.data.paymentIntentId || '');
      } catch (e) {
        setError(e.response?.data?.error || 'Odeme oturumu olusturulamadi.');
      } finally {
        setLoading(false);
      }
    };

    createSession();
  }, []);

  const hasPublishableKey = Boolean(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY);

  return (
    <div className="premium-checkout-page">
      <div className="premium-checkout-shell">
        <aside className="premium-checkout-info">
          <img
            src="/adaptai-logo.png"
            alt="AdaptAI logo"
            style={{ width: 110, height: 110, borderRadius: 12, marginBottom: 12, boxShadow: '0 0 20px rgba(0,255,255,0.35)' }}
          />
          <div className="premium-steps">
            <div className="premium-step premium-step-active">1. Odeme</div>
            <div className="premium-step">2. Bilgiler</div>
          </div>

          <h1>Premium Odeme</h1>
          <p>Sadece bu ekranda kalarak guvenli sekilde odemeni tamamlayabilirsin.</p>

          {canceled && (
            <div className="premium-checkout-cancel-message">
              Odeme islemi iptal edildi. Hazir oldugunda tekrar deneyebilirsin.
            </div>
          )}

          <div className="premium-checkout-price">
            <span className="price-label">Toplam</span>
            <span className="price-value">TRY 30.00</span>
          </div>

          <ul className="premium-checkout-benefits">
            <li>AI destekli premium analizler</li>
            <li>Kisisel antrenman planlari</li>
            <li>Detayli ilerleme takibi</li>
            <li>Guvenli Stripe altyapisi</li>
          </ul>

          <Link className="premium-checkout-back" to="/register">
            Standart kayita don
          </Link>
        </aside>

        <section className="premium-checkout-frame">
          <div className="premium-checkout-frame-head">
            <span className="secure-dot" />
            Guvenli odeme alani (Stripe)
          </div>

          {loading ? (
            <div className="premium-checkout-error">
              <h2>Odeme hazirlaniyor</h2>
            </div>
          ) : error ? (
            <div className="premium-checkout-error">
              <h2>Odeme acilamadi</h2>
              <p>{error}</p>
            </div>
          ) : hasPublishableKey && clientSecret ? (
            <div className="stripe-embed-shell">
              <PremiumStripeElements
                stripePromise={stripePromise}
                clientSecret={clientSecret}
                paymentIntentId={paymentIntentId}
              />
            </div>
          ) : (
            <div className="premium-checkout-error">
              <h2>Stripe ayari eksik</h2>
              <p>
                <code>REACT_APP_STRIPE_PUBLISHABLE_KEY</code> tanimli degil. Client tarafina bu keyi
                ekledikten sonra odeme ekrani acilir.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default PremiumCheckoutPage;
