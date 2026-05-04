require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes    = require('./routes/auth');
const doctorRoutes  = require('./routes/doctors');
const contactRoutes = require('./routes/contact');

const app = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ────────────────────────────────────────────────
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',    authRoutes);
app.use('/api/doctors', doctorRoutes);
app.use('/api/contact', contactRoutes);

// ── Health check ──────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    message: '🏥 DocSpot API is running',
    version: '1.0.0',
    endpoints: {
      auth:    '/api/auth/register  |  /api/auth/login  |  /api/auth/me',
      doctors: '/api/doctors        |  /api/doctors/:id',
      contact: '/api/contact',
      stats:   '/api/doctors/stats  (admin)',
    }
  });
});

// ── 404 handler ───────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found.` });
});

// ── Global error handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err.message);
  res.status(500).json({ error: 'Internal server error.' });
});

// ── Start server ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 DocSpot API running at http://localhost:${PORT}`);
  console.log(`📋 API docs: http://localhost:${PORT}/\n`);
});
