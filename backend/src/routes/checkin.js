const express = require('express');
const router = express.Router();
const CheckIn = require('../models/CheckIn');
const authMiddleware = require('../middleware/auth');

// Get check-in history
router.get('/', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 30;
    const checkIns = await CheckIn.findByUserId(req.user.id, limit);
    
    res.json({
      success: true,
      check_ins: checkIns.map(c => ({
        id: c.id,
        check_in_date: c.check_in_date,
        check_in_time: c.check_in_time,
        note: c.note,
      }))
    });
  } catch (error) {
    console.error('Get check-ins error:', error);
    res.status(500).json({ error: 'Failed to get check-ins' });
  }
});

// Get today's check-in status
router.get('/today', authMiddleware, async (req, res) => {
  try {
    const checkIn = await CheckIn.findTodayByUserId(req.user.id);
    const streak = await CheckIn.getStreak(req.user.id);
    const total = await CheckIn.getTotalCheckIns(req.user.id);
    
    res.json({
      success: true,
      checked_in_today: !!checkIn,
      check_in: checkIn ? {
        id: checkIn.id,
        check_in_date: checkIn.check_in_date,
        check_in_time: checkIn.check_in_time,
        note: checkIn.note,
      } : null,
      stats: {
        streak,
        total_check_ins: total,
      }
    });
  } catch (error) {
    console.error('Get today check-in error:', error);
    res.status(500).json({ error: 'Failed to get check-in status' });
  }
});

// Create check-in
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { note } = req.body;
    
    const checkIn = await CheckIn.create({
      user_id: req.user.id,
      note,
    });

    if (checkIn.already_checked_in) {
      return res.status(400).json({
        success: false,
        error: 'Already checked in today',
        check_in: {
          id: checkIn.id,
          check_in_date: checkIn.check_in_date,
          check_in_time: checkIn.check_in_time,
          note: checkIn.note,
        }
      });
    }

    const streak = await CheckIn.getStreak(req.user.id);
    const total = await CheckIn.getTotalCheckIns(req.user.id);

    res.status(201).json({
      success: true,
      message: 'Check-in successful! 🎉',
      check_in: {
        id: checkIn.id,
        check_in_date: checkIn.check_in_date,
        check_in_time: checkIn.check_in_time,
        note: checkIn.note,
      },
      stats: {
        streak,
        total_check_ins: total,
      }
    });
  } catch (error) {
    console.error('Create check-in error:', error);
    res.status(500).json({ error: 'Failed to create check-in' });
  }
});

// Get statistics
router.get('/stats', authMiddleware, async (req, res) => {
  try {
    const streak = await CheckIn.getStreak(req.user.id);
    const total = await CheckIn.getTotalCheckIns(req.user.id);
    const lastCheckIn = await CheckIn.getLastCheckIn(req.user.id);
    const daysSince = await CheckIn.getDaysSinceLastCheckIn(req.user.id);
    
    res.json({
      success: true,
      stats: {
        streak,
        total_check_ins: total,
        last_check_in: lastCheckIn ? lastCheckIn.check_in_date : null,
        days_since_last_check_in: daysSince,
      }
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get statistics' });
  }
});

module.exports = router;
