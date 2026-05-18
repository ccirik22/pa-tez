import React, { useMemo } from 'react';
import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
import { useNavigate } from 'react-router-dom';

const STRIPE_ELEMENTS_APPEARANCE = {
  theme: 'night',
  variables: {
    colorPrimary: '#c026ff',
    colorBackground: '#140f25',
    colorText: '#f3e8ff',
    colorDanger: '#ff7a9c',
    borderRadius: '12px',
    spacingUnit: '4px'
  }
};

const CheckoutForm = ({ paymentIntentId }) => {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!stripe || !elements) {
      return;
    }

    setSubmitting(true);
    const { error: stripeError, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required'
    });
    setSubmitting(false);

    if (stripeError) {
      setError(stripeError.message || 'Odeme tamamlanamadi.');
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      navigate(
        `/premium/register/details?payment_intent_id=${encodeURIComponent(paymentIntent.id || paymentIntentId)}`
      );
      return;
    }

    setError('Odeme sonucu alinmadi. Lutfen tekrar deneyin.');
  };

  return (
    <form onSubmit={handleSubmit} className="stripe-form-shell">
      <PaymentElement />
      {error && <p className="stripe-form-error">{error}</p>}
      <button className="stripe-pay-button" type="submit" disabled={!stripe || !elements || submitting}>
        {submitting ? 'Odeme aliniyor...' : 'TRY 30.00 ODE'}
      </button>
    </form>
  );
};

/**
 * clientSecret yalnızca mount anında verilir; üst bileşen yenilense bile Stripe uyarısı tetiklenmesin diye ayrı modül.
 */
export default function PremiumStripeElements({ stripePromise, clientSecret, paymentIntentId }) {
  const options = useMemo(
    () => ({
      clientSecret,
      appearance: STRIPE_ELEMENTS_APPEARANCE
    }),
    [clientSecret]
  );

  if (!stripePromise || !clientSecret) {
    return null;
  }

  return (
    <Elements stripe={stripePromise} options={options} key={clientSecret}>
      <CheckoutForm paymentIntentId={paymentIntentId} />
    </Elements>
  );
}
