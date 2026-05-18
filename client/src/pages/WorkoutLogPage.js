import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Navigation from '../components/Navigation';
import './WorkoutLogPage.css';

const WorkoutLogPage = () => {
  const [exercises, setExercises] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    exercise_id: '',
    weight_kg: '',
    reps: '',
    workout_date: new Date().toISOString().split('T')[0],
    note: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [exercisesRes, logsRes] = await Promise.all([
        axios.get('/api/workouts/exercises'),
        axios.get('/api/workouts/logs')
      ]);
      setExercises(exercisesRes.data);
      setLogs(logsRes.data);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await axios.post('/api/workouts/log', formData);
      alert('Antrenman başarıyla kaydedildi!');
      setShowForm(false);
      setFormData({
        exercise_id: '',
        weight_kg: '',
        reps: '',
        workout_date: new Date().toISOString().split('T')[0],
        note: ''
      });
      fetchData();
    } catch (error) {
      console.error('Error logging workout:', error);
      alert('Kayıt sırasında bir hata oluştu');
    }
  };

  const handleDeleteLog = async (logId) => {
    const ok = window.confirm('Bu antrenman kaydini silmek istiyor musun?');
    if (!ok) return;
    try {
      await axios.delete(`/api/workouts/log/${logId}`);
      setLogs((prev) => prev.filter((l) => l.id !== logId));
    } catch (error) {
      console.error('Error deleting workout log:', error);
      alert('Kayit silinemedi');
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
    <div className="workout-log-page">
      <Navigation />
      <div className="workout-log-container">
        <div className="workout-log-header">
          <h1>Antrenman Kayıtları</h1>
          <button
            onClick={() => setShowForm(!showForm)}
            className="add-log-button"
          >
            {showForm ? 'İptal' : '+ Yeni Kayıt'}
          </button>
        </div>

        {showForm && (
          <div className="log-form-card">
            <h2>Antrenman Kaydet</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label>Egzersiz *</label>
                  <select
                    name="exercise_id"
                    value={formData.exercise_id}
                    onChange={handleChange}
                    required
                  >
                    <option value="">Seçiniz</option>
                    {exercises.map(exercise => (
                      <option key={exercise.id} value={exercise.id}>
                        {exercise.name} ({exercise.muscle_group})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Tarih *</label>
                  <input
                    type="date"
                    name="workout_date"
                    value={formData.workout_date}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Ağırlık (kg)</label>
                  <input
                    type="number"
                    name="weight_kg"
                    value={formData.weight_kg}
                    onChange={handleChange}
                    step="0.5"
                    min="0"
                  />
                </div>

                <div className="form-group">
                  <label>Tekrar</label>
                  <input
                    type="number"
                    name="reps"
                    value={formData.reps}
                    onChange={handleChange}
                    min="1"
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Notlar</label>
                <textarea
                  name="note"
                  value={formData.note}
                  onChange={handleChange}
                  rows="3"
                  placeholder="Antrenman hakkında notlarınız..."
                />
              </div>

              <button type="submit" className="submit-button">
                Kaydet
              </button>
            </form>
          </div>
        )}

        <div className="logs-container">
          {logs.length > 0 ? (
            <div className="logs-list">
              {logs.map(log => (
                <div key={log.id} className="log-card">
                  <div className="log-header">
                    <h3>{log.exercise_name}</h3>
                    <span className="log-date">
                      {new Date(log.workout_date).toLocaleDateString('tr-TR')}
                    </span>
                  </div>
                  <div className="log-details">
                    {log.weight_kg && (
                      <span className="log-detail">Ağırlık: {log.weight_kg} kg</span>
                    )}
                    {log.reps && (
                      <span className="log-detail">Tekrar: {log.reps}</span>
                    )}
                    <span className="log-muscle">{log.muscle_group}</span>
                  </div>
                  {log.note && (
                    <p className="log-note">{log.note}</p>
                  )}
                  <button
                    type="button"
                    className="view-button"
                    style={{ marginTop: '10px', backgroundColor: '#8b1e2d' }}
                    onClick={() => handleDeleteLog(log.id)}
                  >
                    Kaydi Sil
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Henüz antrenman kaydınız yok</p>
              <p className="empty-subtitle">Yukarıdaki butona tıklayarak ilk kaydınızı oluşturun</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkoutLogPage;

