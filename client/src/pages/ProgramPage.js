import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navigation from '../components/Navigation';
import './ProgramPage.css';

const ProgramPage = () => {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [profile, setProfile] = useState(null);
  const [goal, setGoal] = useState('Genel Fitness');

  useEffect(() => {
    fetchPrograms();
  }, []);

  const fetchPrograms = async () => {
    try {
      const [programRes, profileRes] = await Promise.all([
        axios.get('/api/programs/my-programs'),
        axios.get('/api/users/profile')
      ]);
      setPrograms(programRes.data);
      setProfile(profileRes.data);
    } catch (error) {
      console.error('Error fetching programs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateProgram = async () => {
    setCreating(true);
    try {
      const payload = Number(profile?.is_premium) === 1 ? { goal } : {};
      await axios.post('/api/programs/create', payload);
      alert('Antrenman programı başarıyla oluşturuldu!');
      fetchPrograms();
    } catch (error) {
      console.error('Error creating program:', error);
      const errorMessage = error.response?.data?.error || error.response?.data?.details || 'Program oluşturulurken bir hata oluştu';
      alert(`Hata: ${errorMessage}`);
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteProgram = async (programId) => {
    if (!window.confirm('Bu programı silmek istediğinizden emin misiniz?')) {
      return;
    }

    try {
      await axios.delete(`/api/programs/${programId}`);
      alert('Program başarıyla silindi!');
      fetchPrograms();
    } catch (error) {
      console.error('Error deleting program:', error);
      alert('Program silinirken bir hata oluştu');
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
    <div className="program-page">
      <Navigation />
      <div className="program-container">
        <div className="program-header">
          <h1>Antrenman Programları</h1>
          <button
            onClick={handleCreateProgram}
            className="create-program-button"
            disabled={creating}
          >
            {creating ? 'Oluşturuluyor...' : '+ Yeni Program Oluştur'}
          </button>
        </div>

        {Number(profile?.is_premium) === 1 && (
          <div className="create-form-card">
            <h2>Premium Kategori</h2>
            <div className="form-group">
              <label>Program Kategorisi</label>
              <select value={goal} onChange={(e) => setGoal(e.target.value)}>
                <option value="Kas Kazanımı">Kas Kazanımı</option>
                <option value="Güç Artışı">Güç Artışı</option>
                <option value="Yağ Kaybı">Yağ Kaybı</option>
                <option value="Genel Fitness">Genel Fitness</option>
                <option value="Dayanıklılık">Dayanıklılık</option>
                <option value="Esneklik">Esneklik</option>
              </select>
            </div>
            <p className="empty-subtitle">Aynı kategoride 30 gün içinde tekrar program oluşturulamaz.</p>
          </div>
        )}

        <div className="programs-grid">
          {programs.length > 0 ? (
            programs.map(program => (
              <div key={program.id} className="program-card">
                <h3>{program.program_name}</h3>
                <p className="program-goal">Hedef: {program.goal || 'Genel Fitness'}</p>
                <p className="program-date">
                  Oluşturulma: {new Date(program.created_at).toLocaleDateString('tr-TR')}
                </p>
                <p className="program-exercises">
                  {program.exercise_count || 0} Egzersiz
                </p>
                <div className="program-actions">
                  <button
                    onClick={() => navigate(`/programs/${program.id}`)}
                    className="view-details-button"
                  >
                    Detayları Gör
                  </button>
                  <button
                    onClick={() => handleDeleteProgram(program.id)}
                    className="delete-button"
                  >
                    Sil
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">
              <p>Henüz antrenman programınız yok</p>
              <p className="empty-subtitle">Yukarıdaki butona tıklayarak otomatik program oluşturun</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProgramPage;

