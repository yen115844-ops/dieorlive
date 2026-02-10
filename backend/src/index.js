const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const profileRoutes = require('./routes/profile');
const contactsRoutes = require('./routes/contacts');
const checkInRoutes = require('./routes/checkin');
const adminRoutes = require('./routes/admin');
const SchedulerService = require('./services/SchedulerService');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Request logging
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/contacts', contactsRoutes);
app.use('/api/checkin', checkInRoutes);
app.use('/api/admin', adminRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    service: 'Die or Live API'
  });
});

// Test endpoints for scheduler (remove in production)
if (process.env.NODE_ENV === 'development') {
  app.post('/api/test/trigger-reminders', async (req, res) => {
    try {
      await SchedulerService.triggerReminderCheck();
      res.json({ success: true, message: 'Reminder check triggered' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/test/trigger-emergency', async (req, res) => {
    try {
      await SchedulerService.triggerEmergencyCheck();
      res.json({ success: true, message: 'Emergency check triggered' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  });
}

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV || 'development'}`);
  
  // Initialize scheduler
  SchedulerService.init();
});

module.exports = app;
