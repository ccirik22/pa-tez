import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navigation from '../components/Navigation';
import { useAuth } from '../context/AuthContext';
import { useExpertConsultHistory } from '../hooks/useExpertConsultHistory';
import { ackAllVisible } from '../utils/expertFeedbackAck';
import './ExpertConsultPage.css';

function formatDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('tr-TR', {
      dateStyle: 'medium',
      timeStyle: 'short'
    });
  } catch {
    return iso;
  }
}

const ExpertConsultPage = () => {
  const { user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const isExpert = Number(user?.is_expert) === 1;
  const { history, listLoading, refresh } = useExpertConsultHistory(isPremium);
  const [expertInbox, setExpertInbox] = useState([]);
  const [expertLoading, setExpertLoading] = useState(false);
  const [expertReplyMap, setExpertReplyMap] = useState({});

  useEffect(() => {
    if (!isPremium || listLoading) return;
    ackAllVisible(history);
  }, [isPremium, listLoading, history]);

  const loadExpertInbox = async () => {
    if (!isExpert) return;
    setExpertLoading(true);
    try {
      const { data } = await axios.get('/api/expert-consult/expert/inbox');
      setExpertInbox(Array.isArray(data) ? data : []);
    } catch {
      setExpertInbox([]);
    } finally {
      setExpertLoading(false);
    }
  };

  useEffect(() => {
    if (!isPremium) return;
    const id = setInterval(() => refresh(), 28000);
    return () => clearInterval(id);
  }, [isPremium, refresh]);

  useEffect(() => {
    if (!isExpert) return;
    loadExpertInbox();
    const id = setInterval(() => loadExpertInbox(), 20000);
    return () => clearInterval(id);
  }, [isExpert]);

  const [message, setMessage] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const getMediaUrl = (filename) =>
    filename ? `/uploads/expert-consult/${filename}` : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!isPremium) return;

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('message', message);
      if (file) {
        fd.append('media', file);
      }
      // Content-Type'ı elle verme: boundary eksik kalır, dosya sunucuya gitmez
      const { data } = await axios.post('/api/expert-consult/submit', fd);

      setSuccess(data.message || 'Kaydedildi.');
      setMessage('');
      setFile(null);
      void refresh();
    } catch (err) {
      const msg = err.response?.data?.error;
      const code = err.response?.status;
      setError(
        code === 429
          ? `${msg || 'Çok fazla istek (429).'} Sunucuyu (npm run dev) yeniden başlatın; eski kod haftalık limit döndürebilir.`
          : msg || 'Gönderim başarısız.'
      );
    } finally {
      setLoading(false);
    }
  };

  const submitExpertReply = async (consultationId) => {
    const feedback = (expertReplyMap[consultationId] || '').trim();
    if (feedback.length < 3) {
      setError('Uzman cevabi en az 3 karakter olmalidir.');
      return;
    }
    try {
      await axios.post('/api/expert-consult/expert/reply', { consultationId, feedback });
      setExpertReplyMap((prev) => ({ ...prev, [consultationId]: '' }));
      setSuccess('Uzman cevabi kaydedildi.');
      await loadExpertInbox();
    } catch (err) {
      setError(err.response?.data?.error || 'Uzman cevabi kaydedilemedi.');
    }
  };

  const deleteExpertMessage = async (consultationId) => {
    if (!window.confirm('Bu mesaji silmek istiyor musun?')) return;
    try {
      await axios.delete(`/api/expert-consult/expert/message/${consultationId}`);
      setSuccess('Mesaj silindi.');
      await loadExpertInbox();
    } catch (err) {
      setError(err.response?.data?.error || 'Mesaj silinemedi.');
    }
  };

  if (!isPremium && !isExpert) {
    return (
      <div className="expert-consult-page">
        <Navigation />
        <div className="expert-consult-container">
          <h1>Uzmana Sor</h1>
          <p className="page-lead">
            Bu ozellik premium uyeler ve uzman hesaplar icin aciktir.
          </p>
        </div>
      </div>
    );
  }

  if (isExpert) {
    return (
      <div className="expert-consult-page">
        <Navigation />
        <div className="expert-consult-container">
          <h1>Uzman Mesaj Kutusu</h1>
          <p className="page-lead">
            Kullanici mesajlari uygulama ici gelir. Buradan cevapladiginizda ilgili kullanicinin hesabinda gorunur.
          </p>
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}
          <div className="form-card">
            <div className="form-actions" style={{ marginBottom: '14px' }}>
              <button type="button" className="submit-btn" onClick={loadExpertInbox} disabled={expertLoading}>
                Listeyi yenile
              </button>
            </div>
            {expertLoading && <p className="form-hint">Yukleniyor...</p>}
            {!expertLoading && expertInbox.length === 0 && <p className="form-hint">Henuz mesaj yok.</p>}
            {!expertLoading &&
              expertInbox.map((row) => (
                <div key={row.id} className="history-card">
                  <div className="history-meta">
                    #{row.id} · {formatDate(row.created_at)} · Kullanici: {row.user_name} ({row.user_email})
                    {row.expert_feedback ? ' · ✅ Cevap verildi' : ' · ⏳ Bekliyor'}
                  </div>
                  <div className="history-msg">{row.message}</div>
                  {row.media_filename ? (
                    <div style={{ marginTop: '8px' }}>
                      {String(row.media_mimetype || '').startsWith('video/') ? (
                        <video
                          controls
                          style={{ width: '100%', borderRadius: '10px' }}
                          src={getMediaUrl(row.media_filename)}
                        />
                      ) : (
                        <img
                          src={getMediaUrl(row.media_filename)}
                          alt="Kullanici medyasi"
                          style={{ width: '100%', borderRadius: '10px' }}
                        />
                      )}
                    </div>
                  ) : null}
                  <div className="form-group" style={{ marginTop: '10px' }}>
                    <label>Uzman cevabi</label>
                    <textarea
                      value={expertReplyMap[row.id] ?? row.expert_feedback ?? ''}
                      onChange={(e) => setExpertReplyMap((prev) => ({ ...prev, [row.id]: e.target.value }))}
                      placeholder="Kullanicinin hesabina gidecek cevabinizi yazin..."
                      maxLength={12000}
                    />
                  </div>
                  <div className="form-actions">
                    <button type="button" className="submit-btn" onClick={() => submitExpertReply(row.id)}>
                      Cevabi Gonder
                    </button>
                    <button
                      type="button"
                      className="submit-btn"
                      style={{ marginLeft: '10px', backgroundColor: '#3a1820' }}
                      onClick={() => deleteExpertMessage(row.id)}
                    >
                      Mesaji Sil
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="expert-consult-page">
      <Navigation />
      <div className="expert-consult-container">
        <h1>Uzmana Sor</h1>
        <p className="page-lead">
          Antrenman formunuzu veya tekniğinizi değerlendirmek için kısa bir video veya fotoğraf yükleyin,
          mesajınızı yazın ve <strong>Gönder</strong>&apos;e basın. İletişim uygulama içinden yürür; PT&apos;nin
          kişisel bilgileri size gösterilmez. Uzman yanıtı hazır olduğunda aynı sayfadaki geçmişte görünür.
          Sistem tamamen uygulama ici mesajlasma ile calisir.
        </p>

        <div className="expert-card">
          <img src="/expert-pt.png" alt="Uzman PT" />
          <div className="expert-card-body">
            <h2>Emre Yılmaz</h2>
            <div className="expert-role">Baş antrenör · Hareket analizi</div>
            <p className="expert-bio">
              Hacettepe Üniversitesi Spor Bilimleri ve Teknolojisi mezunu. 12 yılı aşkın süredir
              fonksiyonel antrenman, kuvvet ve kondisyon alanında çalışıyor; özellikle hareket kalitesi ve
              sakatlık önleme üzerine danışmanlık veriyor.
            </p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form className="form-card" onSubmit={handleSubmit}>
          <h3>Gönderim formu</h3>
          <p className="form-hint">
            Yan açı veya 45° gibi net bir açıdan çekilmiş kısa video en iyisidir. Dosya en fazla 80 MB;
            MP4, WEBM, MOV veya JPEG/PNG kabul edilir.
          </p>

          <div className="form-group">
            <label htmlFor="expert-media">Video veya fotoğraf (isteğe bağlı)</label>
            <input
              id="expert-media"
              type="file"
              accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
              onChange={(ev) => setFile(ev.target.files?.[0] || null)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="expert-msg">Mesajınız</label>
            <textarea
              id="expert-msg"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Örn: squat derinliği ve diz hizası hakkında geri bildirim istiyorum..."
              maxLength={8000}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? 'Gönderiliyor…' : 'Gönder'}
            </button>
          </div>
        </form>

        <div className="form-card">
          <h3>Geçmiş gönderimler</h3>
          <p className="form-hint">
            <strong>Uzman yaniti</strong> burada gosterilir. Yanitlar uzman hesabindan uygulama ici gonderilir.
          </p>
          <div className="form-actions" style={{ marginBottom: '14px' }}>
            <button type="button" className="submit-btn" onClick={() => refresh()} disabled={listLoading}>
              Listeyi yenile
            </button>
          </div>
          {listLoading && <p className="form-hint">Yükleniyor…</p>}
          {!listLoading && history.length === 0 && (
            <p className="form-hint">Henüz gönderiminiz yok.</p>
          )}
          {!listLoading &&
            history.map((row) => (
              <div key={row.id} className="history-card">
                <div className="history-meta">
                  #{row.id} · {formatDate(row.created_at)}
                  {row.media_filename ? ' · Medya eklendi' : ' · Sadece metin'}
                </div>
                <div className="history-msg">{row.message}</div>
                {row.expert_feedback ? (
                  <div className="history-feedback">
                    <strong>Uzman geri bildirimi:</strong>
                    <br />
                    {row.expert_feedback}
                  </div>
                ) : (
                  <div className="history-pending">Uzman değerlendirmesi bekleniyor.</div>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};

export default ExpertConsultPage;
