const path = require('path');
require('dotenv').config();

if (
  process.env.NODE_ENV !== 'production' &&
  process.env.MAIL_INSECURE_TLS === '1' &&
  process.env.NODE_TLS_REJECT_UNAUTHORIZED !== '0'
) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Simple health check for mobile network diagnostics
app.get('/api/health', (req, res) => {
  res.json({ ok: true, service: 'sportez-api' });
});

// Serve uploaded files
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/workouts', require('./routes/workouts'));
app.use('/api/programs', require('./routes/programs'));
app.use('/api/body-analysis', require('./routes/bodyAnalysis'));
app.use('/api/nutrition', require('./routes/nutrition'));
app.use('/api/expert-consult', require('./routes/expertConsult'));

// Serve static files from React app in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../client/build')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../client/build', 'index.html'));
  });
}

const server = app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(
      `[server] Port ${PORT} zaten kullanımda (ikinci kez npm run server / nodemon açılmış olabilir).\n` +
        `Çözüm: Görev Yöneticisi’nden eski "Node.js" süreçlerini kapat veya PowerShell:\n` +
        `  Get-NetTCPConnection -LocalPort ${PORT} -ErrorAction SilentlyContinue | Select OwningProcess\n` +
        `  Stop-Process -Id <PID> -Force`
    );
    process.exit(1);
  }
  throw err;
});

