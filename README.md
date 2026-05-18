# SportEz - AI Destekli Kişisel Antrenman Uygulaması

Yapay zeka destekli, kişiselleştirilmiş antrenman programları oluşturan web uygulaması.

## Özellikler

- 🎯 **Standart Paket**: Tam fonksiyonel antrenman yönetimi
- 👤 **Kullanıcı Kayıt/Giriş**: Güvenli kimlik doğrulama sistemi
- 📊 **Profil Yönetimi**: Fiziksel veriler ve antrenman tercihleri
- 🤖 **AI Antrenman Programı**: OpenAI ile kişiselleştirilmiş program oluşturma
- 📝 **Antrenman Takibi**: Detaylı antrenman kayıtları
- 📸 **Vücut Analizi**: AI destekli görüntü analizi

## Teknolojiler

### Backend
- Node.js + Express
- MySQL
- JWT Authentication
- OpenAI API

### Frontend
- React
- React Router
- Axios
- Cyberpunk Tema

## Kurulum

### Gereksinimler
- Node.js (v14+)
- MySQL (v8+)
- npm veya yarn

### Adımlar

1. **Projeyi klonlayın**
```bash
git clone <repo-url>
cd sportez-fitness-app
```

2. **Backend bağımlılıklarını yükleyin**
```bash
npm install
```

3. **Frontend bağımlılıklarını yükleyin**
```bash
cd client
npm install
cd ..
```

4. **MySQL veritabanını hazırlayın**
- MySQL'de `sportez` adında bir veritabanı oluşturun
- Gerekli tabloları oluşturun (SQL dosyaları projede mevcut)

5. **Veritabanı bağlantısını yapılandırın**
`server/config/database.js` dosyasında şifre ve kullanıcı adını kontrol edin:
```javascript
password: 'anan321',  // MySQL şifreniz
```

6. **Uygulamayı başlatın**

Geliştirme modu (hem backend hem frontend):
```bash
npm run dev
```

Sadece backend:
```bash
npm run server
```

Sadece frontend:
```bash
npm run client
```

## Kullanım

1. Tarayıcıda `http://localhost:3000` adresine gidin
2. Standart Paket'e tıklayarak kayıt olun
3. Profil bilgilerinizi tamamlayın
4. AI destekli antrenman programı oluşturun
5. Antrenmanlarınızı kaydedin ve takip edin

## API Endpoints

### Authentication
- `POST /api/auth/register` - Kullanıcı kaydı
- `POST /api/auth/login` - Kullanıcı girişi

### Users
- `GET /api/users/profile` - Profil bilgileri
- `PUT /api/users/profile` - Profil güncelleme

### Programs
- `POST /api/programs/create` - AI antrenman programı oluştur
- `GET /api/programs/my-programs` - Kullanıcının programları
- `GET /api/programs/:id` - Program detayları

### Workouts
- `POST /api/workouts/log` - Antrenman kaydet
- `GET /api/workouts/logs` - Antrenman kayıtları
- `GET /api/workouts/exercises` - Egzersiz listesi

### Body Analysis
- `POST /api/body-analysis/analyze` - Vücut analizi yap
- `GET /api/body-analysis/history` - Analiz geçmişi

## Veritabanı Yapısı

- `users` - Kullanıcı bilgileri
- `workout_programs` - Antrenman programları
- `workout_logs` - Antrenman kayıtları
- `program_exercises` - Program egzersizleri
- `exercises` - Egzersiz listesi
- `body_analysis` - Vücut analiz sonuçları

## Notlar

- Premium Paket şu anda pasif durumda
- OpenAI API key projede mevcut (production'da environment variable kullanın)
- Body analysis için fotoğraf yükleme özelliği aktif
- Tüm veriler MySQL veritabanında saklanır

## Lisans

MIT License

