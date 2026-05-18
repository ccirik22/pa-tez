import { useState, useEffect, useCallback } from 'react';
import axios from 'axios';

/**
 * Uzmana Sor geçmişi — ayrı modül (HMR bazen eski `loadHistory` yamasında TDZ üretiyordu).
 */
export function useExpertConsultHistory(isPremium) {
  const [history, setHistory] = useState([]);
  const [listLoading, setListLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!isPremium) {
      setListLoading(false);
      return;
    }
    try {
      const { data } = await axios.get('/api/expert-consult/mine');
      setHistory(Array.isArray(data) ? data : []);
    } catch {
      setHistory([]);
    } finally {
      setListLoading(false);
    }
  }, [isPremium]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { history, listLoading, refresh };
}
