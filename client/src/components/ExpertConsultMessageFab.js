import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { countUnreadExpertReplies } from '../utils/expertFeedbackAck';
import './ExpertConsultMessageFab.css';

const POLL_MS = 22000;

const ExpertConsultMessageFab = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  const isPremium = Number(user?.is_premium) === 1;
  const isExpert = Number(user?.is_expert) === 1;
  const loggedIn = Boolean(user);

  const poll = useCallback(async () => {
    if (!isPremium) return;
    try {
      const { data } = await axios.get('/api/expert-consult/mine');
      const rows = Array.isArray(data) ? data : [];
      setUnread(countUnreadExpertReplies(rows));
    } catch {
      setUnread(0);
    }
  }, [isPremium]);

  useEffect(() => {
    if (loading || !loggedIn || !isPremium) {
      setUnread(0);
      return undefined;
    }
    void poll();
    const t = setInterval(() => void poll(), POLL_MS);
    return () => clearInterval(t);
  }, [loading, loggedIn, isPremium, poll]);

  if (loading || !loggedIn || !isPremium || isExpert) return null;

  return (
    <button
      type="button"
      className="expert-msg-fab"
      onClick={() => navigate('/uzmana-sor')}
      title="Uzmana Sor — uzman yanıtları"
      aria-label="Uzmana Sor"
    >
      <span className="expert-msg-fab__icon" aria-hidden>
        <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor">
          <path d="M4 4h16c1.1 0 2 .9 2 2v10c0 1.1-.9 2-2 2H8l-5 4v-4H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2zm2 4v2h4V8H6zm0 4v2h8v-2H6zm10-4v2h2V8h-2z" />
        </svg>
      </span>
      {unread > 0 ? (
        <span className="expert-msg-fab__badge" aria-live="polite">
          {unread > 9 ? '9+' : unread}
        </span>
      ) : null}
    </button>
  );
};

export default ExpertConsultMessageFab;
