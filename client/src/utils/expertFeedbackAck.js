const STORAGE_KEY = 'sportez_expert_feedback_ack_v1';

function loadAck() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw);
    return o && typeof o === 'object' ? o : {};
  } catch {
    return {};
  }
}

function saveAck(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore quota */
  }
}

/** Kısa imza: aynı kayıtta PT metni değişirse tekrar "okunmadı" sayılır */
export function feedbackSignature(feedback) {
  if (!feedback) return '';
  const s = String(feedback);
  let h = 0;
  const cap = Math.min(s.length, 3000);
  for (let i = 0; i < cap; i += 1) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return `${s.length}_${h}`;
}

export function countUnreadExpertReplies(rows) {
  if (!Array.isArray(rows) || !rows.length) return 0;
  const ack = loadAck();
  let n = 0;
  for (const r of rows) {
    if (!r.expert_feedback) continue;
    const id = String(r.id);
    if (ack[id] !== feedbackSignature(r.expert_feedback)) n += 1;
  }
  return n;
}

/** Uzmana Sor sayfasında: mevcut yanıtları okundu say */
export function ackAllVisible(rows) {
  if (!Array.isArray(rows) || !rows.length) return;
  const ack = loadAck();
  for (const r of rows) {
    if (!r.expert_feedback) continue;
    ack[String(r.id)] = feedbackSignature(r.expert_feedback);
  }
  saveAck(ack);
}
