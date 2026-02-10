const express = require('express');
const router = express.Router();
const User = require('../models/User');
const authMiddleware = require('../middleware/auth');

// Get user profile
router.get('/', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Calculate days lived if date_of_birth exists
    let daysLived = null;
    let yearsLived = null;
    let monthsLived = null;

    if (user.date_of_birth) {
      const birthDate = new Date(user.date_of_birth);
      const today = new Date();
      
      const diffTime = Math.abs(today - birthDate);
      daysLived = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      yearsLived = Math.floor(daysLived / 365.25);
      monthsLived = Math.floor(daysLived / 30.44);
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        gender: user.gender,
        date_of_birth: user.date_of_birth,
        phone: user.phone,
        avatar_url: user.avatar_url,
        reminder_time_1: user.reminder_time_1,
        reminder_time_2: user.reminder_time_2,
        is_active: user.is_active,
        created_at: user.created_at,
      },
      life_stats: {
        days_lived: daysLived,
        months_lived: monthsLived,
        years_lived: yearsLived,
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
});

// Update user profile
router.put('/', authMiddleware, async (req, res) => {
  try {
    const { full_name, gender, date_of_birth, phone, avatar_url, reminder_time_1, reminder_time_2 } = req.body;
    
    const updatedUser = await User.update(req.user.id, {
      full_name,
      gender,
      date_of_birth,
      phone,
      avatar_url,
      reminder_time_1,
      reminder_time_2,
    });

    // Calculate days lived
    let daysLived = null;
    let yearsLived = null;
    let monthsLived = null;

    if (updatedUser.date_of_birth) {
      const birthDate = new Date(updatedUser.date_of_birth);
      const today = new Date();
      
      const diffTime = Math.abs(today - birthDate);
      daysLived = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      yearsLived = Math.floor(daysLived / 365.25);
      monthsLived = Math.floor(daysLived / 30.44);
    }

    res.json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        full_name: updatedUser.full_name,
        gender: updatedUser.gender,
        date_of_birth: updatedUser.date_of_birth,
        phone: updatedUser.phone,
        avatar_url: updatedUser.avatar_url,
        reminder_time_1: updatedUser.reminder_time_1,
        reminder_time_2: updatedUser.reminder_time_2,
      },
      life_stats: {
        days_lived: daysLived,
        months_lived: monthsLived,
        years_lived: yearsLived,
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Update FCM token
router.put('/fcm-token', authMiddleware, async (req, res) => {
  try {
    const { fcm_token } = req.body;
    
    console.log('FCM token update request for user:', req.user.id, 'token:', fcm_token ? 'provided' : 'missing');
    
    if (!fcm_token) {
      return res.status(400).json({ error: 'FCM token is required' });
    }

    const result = await User.updateFcmToken(req.user.id, fcm_token);
    console.log('FCM token updated successfully for user:', req.user.id);

    res.json({
      success: true,
      message: 'FCM token updated successfully'
    });
  } catch (error) {
    console.error('Update FCM token error:', error);
    res.status(500).json({ error: 'Failed to update FCM token' });
  }
});

module.exports = router;
