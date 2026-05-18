import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Navigation from '../components/Navigation';
import './ExerciseLibraryPage.css';

const EXERCISE_LIBRARY = [
  {
    id: 'barbell-squat',
    name: 'Barbell Squat',
    category: 'Bacak',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/ultWZbUMPL8',
    notes: 'Core sabit, dizleri ayak ucuyla hizali tut.',
  },
  {
    id: 'romanian-deadlift',
    name: 'Romanian Deadlift',
    category: 'Arka Bacak',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/2SHsk9AzdjA',
    notes: 'Kalca geriye, sirt notr, bar vucuda yakin.',
  },
  {
    id: 'bench-press',
    name: 'Bench Press',
    category: 'Gogus',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/rT7DgCr-3pg',
    notes: 'Omuzlari geriye kilitle, kontrollu inis yap.',
  },
  {
    id: 'incline-dumbbell-press',
    name: 'Incline Dumbbell Press',
    category: 'Gogus',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/8iPEnn-ltC8',
    notes: 'Dirsek acisini koru, ust goguse odaklan.',
  },
  {
    id: 'pull-up',
    name: 'Pull-Up',
    category: 'Sirt',
    level: 'Ileri',
    videoUrl: 'https://www.youtube.com/embed/eGo4IYlbE5g',
    notes: 'Kurek kemiklerini asagi al, sallanmadan cek.',
  },
  {
    id: 'lat-pulldown',
    name: 'Lat Pulldown',
    category: 'Sirt',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/CAwf7n6Luuc',
    notes: 'Bari gogse cekerken gogsu dik tut.',
  },
  {
    id: 'overhead-press',
    name: 'Overhead Press',
    category: 'Omuz',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/2yjwXTZQDDI',
    notes: 'Kalca sik, beli koru, bar dik hizada ilerlesin.',
  },
  {
    id: 'lateral-raise',
    name: 'Dumbbell Lateral Raise',
    category: 'Omuz',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/3VcKaXpzqRo',
    notes: 'Hafif kirik dirsek, momentum kullanma.',
  },
  {
    id: 'barbell-row',
    name: 'Barbell Row',
    category: 'Sirt',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/kBWAon7ItDw',
    notes: 'Gogsu acik tut, beli yuvarlama.',
  },
  {
    id: 'plank',
    name: 'Plank',
    category: 'Core',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/pSHjTRCQxIw',
    notes: 'Vucut duz cizgi, kalca ne dusuk ne yuksek.',
  },
  {
    id: 'hanging-leg-raise',
    name: 'Hanging Leg Raise',
    category: 'Core',
    level: 'Ileri',
    videoUrl: 'https://www.youtube.com/embed/l4kQd9eWclE',
    notes: 'Hareketi salinimla degil karindan baslat.',
  },
  {
    id: 'hip-thrust',
    name: 'Hip Thrust',
    category: 'Kalca',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/LM8XHLYJoYs',
    notes: 'Ust noktada kalcayi tam sik, belden itme.',
  },
  {
    id: 'bulgarian-split-squat',
    name: 'Bulgarian Split Squat',
    category: 'Bacak',
    level: 'Orta',
    videoUrl: 'https://www.youtube.com/embed/2C-uNgKwPLE',
    notes: 'On diz-ayak hatti korunur, dengeyi core ile sagla.',
  },
  {
    id: 'deadlift',
    name: 'Conventional Deadlift',
    category: 'Arka Bacak',
    level: 'Ileri',
    videoUrl: 'https://www.youtube.com/embed/op9kVnSso6Q',
    notes: 'Bari bacaklara yakin tut, bel notr kalmali.',
  },
  {
    id: 'seated-cable-row',
    name: 'Seated Cable Row',
    category: 'Sirt',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/HJSVR_67OlM',
    notes: 'Cekerken gogus acik, omuzlar kulaga cikmasin.',
  },
  {
    id: 'face-pull',
    name: 'Face Pull',
    category: 'Omuz',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/rep-qVOkqgk',
    notes: 'Arka omuz aktivasyonu icin ipi yuz hizasina cek.',
  },
  {
    id: 'triceps-pushdown',
    name: 'Triceps Pushdown',
    category: 'Kol',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/2-LAMcpzODU',
    notes: 'Dirsekler sabit, hareket sadece onkoldan gelsin.',
  },
  {
    id: 'barbell-curl',
    name: 'Barbell Curl',
    category: 'Kol',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/kwG2ipFRgfo',
    notes: 'Dirsekleri govdeye yakin tut, salinim yapma.',
  },
  {
    id: 'calf-raise',
    name: 'Standing Calf Raise',
    category: 'Bacak',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/-M4-G8p8fmc',
    notes: 'Alt noktada esnet, ustte 1 saniye sik.',
  },
  {
    id: 'russian-twist',
    name: 'Russian Twist',
    category: 'Core',
    level: 'Baslangic',
    videoUrl: 'https://www.youtube.com/embed/wkD8rjkodUI',
    notes: 'Gogus acik, bele yuk bindirmeden kontrollu don.',
  },
];

const ExerciseLibraryPage = () => {
  const { user } = useAuth();
  const isPremium = Number(user?.is_premium) === 1;
  const [searchText, setSearchText] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tum Hareketler');

  const categories = useMemo(
    () => ['Tum Hareketler', ...new Set(EXERCISE_LIBRARY.map((item) => item.category))],
    []
  );

  const filteredExercises = useMemo(() => {
    return EXERCISE_LIBRARY.filter((item) => {
      const categoryMatch =
        activeCategory === 'Tum Hareketler' || item.category === activeCategory;
      const query = searchText.trim().toLowerCase();
      const textMatch =
        !query ||
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.notes.toLowerCase().includes(query);

      return categoryMatch && textMatch;
    });
  }, [activeCategory, searchText]);

  if (!isPremium) {
    return (
      <div className="exercise-library-page">
        <Navigation />
        <div className="exercise-library-container">
          <div className="exercise-library-locked">
            <h1>Hareket Kutuphanesi Premium Ozelligi</h1>
            <p>
              ChatGPT tarafindan onerilen hareketlerin tumunu video destekli olarak gormek icin
              premium uyelige gecis yap.
            </p>
            <Link to="/premium/register" className="exercise-library-upgrade-button">
              Premiuma Gec
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="exercise-library-page">
      <Navigation />
      <div className="exercise-library-container">
        <div className="exercise-library-header">
          <h1>Premium Hareket Kutuphanesi</h1>
          <p>Onerilen tum temel hareketleri kategori ve video ile hizlica incele.</p>
        </div>

        <div className="exercise-library-toolbar">
          <input
            type="text"
            placeholder="Hareket ara (orn: squat, sirt, core)"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <div className="exercise-category-chips">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                className={activeCategory === category ? 'active' : ''}
                onClick={() => setActiveCategory(category)}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className="exercise-library-grid">
          {filteredExercises.map((exercise) => (
            <article key={exercise.id} className="exercise-video-card">
              <div className="exercise-video-frame">
                <iframe
                  src={exercise.videoUrl}
                  title={exercise.name}
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              <div className="exercise-video-content">
                <h2>{exercise.name}</h2>
                <div className="exercise-video-meta">
                  <span>{exercise.category}</span>
                  <span>Seviye: {exercise.level}</span>
                </div>
                <p>{exercise.notes}</p>
              </div>
            </article>
          ))}
        </div>

        {filteredExercises.length === 0 && (
          <div className="exercise-library-empty">Filtreye uygun hareket bulunamadi.</div>
        )}
      </div>
    </div>
  );
};

export default ExerciseLibraryPage;
