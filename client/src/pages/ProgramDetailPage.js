import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Navigation from '../components/Navigation';
import './ProgramDetailPage.css';

const ProgramDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [program, setProgram] = useState(null);
  const [dayList, setDayList] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProgramDetails();
  }, [id]);

  const fetchProgramDetails = async () => {
    try {
      const response = await axios.get(`/api/programs/${id}`);
      setProgram(response.data);
      setDayList(response.data.day_list || []);
    } catch (error) {
      console.error('Error fetching program details:', error);
      alert('Program bulunamadı');
      navigate('/programs');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="page-loading">
        <div className="loading-spinner">Yükleniyor...</div>
      </div>
    );
  }

  if (!program) {
    return null;
  }

  return (
    <div className="program-detail-page">
      <Navigation />
      <div className="program-detail-container">
        <button onClick={() => navigate('/programs')} className="back-button">
          ← Geri
        </button>

        <div className="program-detail-header">
          <h1>{program.program_name}</h1>
          <p className="program-goal">Hedef: {program.goal || 'Genel Fitness'}</p>
          <p className="program-date">
            Oluşturulma: {new Date(program.created_at).toLocaleDateString('tr-TR')}
          </p>
        </div>

        <div className="exercises-section">
          <h2>Gunlere Gore Program</h2>
          {dayList.length > 0 ? (
            <div className="day-groups">
              {dayList.map((dayBlock) => (
                <div key={dayBlock.day} className="day-group">
                  <h3 className="day-title">{dayBlock.day}. Gun</h3>
                  <div className="exercises-list">
                    {dayBlock.exercises.map((exercise, index) => (
                      <div key={exercise.id || `${dayBlock.day}-${index}`} className="exercise-card">
                        <div className="exercise-header">
                          <h3>{exercise.exercise_name}</h3>
                          <span className="muscle-group">{exercise.muscle_group}</span>
                        </div>
                        <div className="exercise-details">
                          <div className="detail-item">
                            <span className="detail-label">Set:</span>
                            <span className="detail-value">{exercise.set_count}</span>
                          </div>
                          <div className="detail-item">
                            <span className="detail-label">Tekrar:</span>
                            <span className="detail-value">{exercise.rep_count}</span>
                          </div>
                        </div>
                        {exercise.description && (
                          <p className="exercise-description">{exercise.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>Bu programda henüz egzersiz bulunmuyor</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProgramDetailPage;

