const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Session = require('../models/Session');
const authMiddleware = require('../middleware/auth');

// Tạo JWT token không hết hạn (chỉ hết hạn khi logout)
const generateToken = (userId, tokenId) => {
  return jwt.sign(
    { userId, tokenId },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '36500d' } // 100 năm
  );
};

// Register/Login - sync with Firebase và trả về JWT token của backend
router.post('/sync', authMiddleware, async (req, res) => {
  try {
    const { fcm_token, device_info } = req.body;
    
    let user = req.user;
    
    // Update FCM token if provided
    if (fcm_token) {
      user = await User.updateFcmToken(user.id, fcm_token);
    }

    // Tạo session và JWT token mới
    const tokenId = uuidv4();
    const ipAddress = req.ip || req.connection.remoteAddress;
    
    await Session.create({
      user_id: user.id,
      token_id: tokenId,
      device_info: device_info || req.headers['user-agent'],
      ip_address: ipAddress
    });

    const backendToken = generateToken(user.id, tokenId);

    res.json({
      success: true,
      token: backendToken, // JWT token không hết hạn
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        gender: user.gender,
        date_of_birth: user.date_of_birth,
        phone: user.phone,
        avatar_url: user.avatar_url,
        is_profile_complete: !!(user.full_name && user.date_of_birth),
        created_at: user.created_at,
      }
    });
  } catch (error) {
    console.error('Auth sync error:', error);
    res.status(500).json({ error: 'Failed to sync user' });
  }
});

// Logout - invalidate token
router.post('/logout', authMiddleware, async (req, res) => {
  try {
    if (req.tokenId) {
      await Session.invalidate(req.tokenId);
    }
    
    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Failed to logout' });
  }
});

// Logout từ tất cả thiết bị
router.post('/logout-all', authMiddleware, async (req, res) => {
  try {
    await Session.invalidateAllByUserId(req.user.id);
    
    res.json({
      success: true,
      message: 'Logged out from all devices successfully'
    });
  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({ error: 'Failed to logout from all devices' });
  }
});

// Lấy danh sách sessions đang hoạt động
router.get('/sessions', authMiddleware, async (req, res) => {
  try {
    const sessions = await Session.findActiveByUserId(req.user.id);
    
    res.json({
      success: true,
      sessions: sessions.map(s => ({
        id: s.id,
        device_info: s.device_info,
        ip_address: s.ip_address,
        created_at: s.created_at,
        last_used_at: s.last_used_at,
        is_current: s.token_id === req.tokenId
      }))
    });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ error: 'Failed to get sessions' });
  }
});

// Get current user
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    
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
        is_profile_complete: !!(user.full_name && user.date_of_birth),
        created_at: user.created_at,
      }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to get user' });
  }
});

module.exports = router;
