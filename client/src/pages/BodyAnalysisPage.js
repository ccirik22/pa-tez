import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Navigation from '../components/Navigation';
import './BodyAnalysisPage.css';

const BodyAnalysisPage = () => {
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get('/api/body-analysis/history');
      setHistory(response.data);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDeleteAnalysis = async (id) => {
    if (!window.confirm('Bu analizi silmek istediğinize emin misiniz?')) return;
    try {
      await axios.delete(`/api/body-analysis/${id}`);
      fetchHistory();
    } catch (error) {
      console.error('Error deleting analysis:', error);
      alert('Silinirken bir hata oluştu');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      alert('Lütfen bir fotoğraf seçin');
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('photo', selectedFile);

    try {
      await axios.post('/api/body-analysis/analyze', formData);
      alert('Vücut analizi tamamlandı!');
      setSelectedFile(null);
      setPreview(null);
      fetchHistory();
    } catch (error) {
      console.error('Error analyzing body:', error);
      const serverMessage = error.response?.data?.error;
      if (error.response?.data?.upgrade_required) {
        const accepted = window.confirm(
          `${serverMessage}\n\nPremium sayfasina gitmek ister misiniz?`
        );
        if (accepted) {
          navigate('/premium/register');
        }
      } else {
        alert(serverMessage || 'Analiz sırasında bir hata oluştu');
      }
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner">Yükleniyor...</div>
      </div>
    );
  }

  return (
    <div className="body-analysis-page">
      <Navigation />
      <div className="body-analysis-container">
        <h1>Vücut Analizi</h1>
        <p className="page-description">
          Fotoğrafınızı yükleyerek AI destekli vücut analizi yapın
        </p>

        <div className="analysis-form-card">
          <h2>Yeni Analiz</h2>
          <form onSubmit={handleSubmit}>
            <div className="file-upload-area">
              {preview ? (
                <div className="preview-container">
                  <img src={preview} alt="Preview" className="preview-image" />
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedFile(null);
                      setPreview(null);
                    }}
                    className="remove-button"
                  >
                    Kaldır
                  </button>
                </div>
              ) : (
                <label className="file-label">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileSelect}
                    style={{ display: 'none' }}
                  />
                  <div className="upload-placeholder">
                    <span>📷</span>
                    <p>Fotoğraf Seç</p>
                    <p className="upload-hint">JPG, PNG (Max 5MB)</p>
                  </div>
                </label>
              )}
            </div>

            <button
              type="submit"
              className="analyze-button"
              disabled={!selectedFile || uploading}
            >
              {uploading ? 'Analiz Yapılıyor...' : 'Analiz Et'}
            </button>
          </form>
        </div>

        <div className="history-section">
          <h2>Analiz Geçmişi</h2>
          {history.length > 0 ? (
            <div className="history-list">
              {history.map(analysis => (
                <div key={analysis.id} className="analysis-card">
                  <button
                    type="button"
                    onClick={() => handleDeleteAnalysis(analysis.id)}
                    className="analysis-delete-button"
                    title="Analizi sil"
                  >
                    ×
                  </button>
                  <div className="analysis-header">
                    <h3>Analiz #{analysis.id}</h3>
                    <span className="analysis-date">
                      {new Date(analysis.created_at).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                  {analysis.photo_url && (
                    <div className="analysis-photo">
                      <img
                        src={`http://localhost:5000${analysis.photo_url}`}
                        alt="Body analysis"
                        className="analysis-image"
                      />
                    </div>
                  )}
                  <div className="analysis-metrics">
                    {analysis.bmi && (
                      <div className="metric">
                        <span className="metric-label">BMI:</span>
                        <span className="metric-value">{analysis.bmi}</span>
                      </div>
                    )}
                    {analysis.body_type && (
                      <div className="metric">
                        <span className="metric-label">Vücut Tipi:</span>
                        <span className="metric-value">{analysis.body_type}</span>
                      </div>
                    )}
                  </div>
                  {analysis.analysis_result && (
                    <div className="analysis-result">
                      <h4>Analiz Sonucu:</h4>
                      <p>{analysis.analysis_result}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Henüz analiz yapılmamış</p>
              <p className="empty-subtitle">Yukarıdan fotoğraf yükleyerek analiz yapın</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BodyAnalysisPage;

