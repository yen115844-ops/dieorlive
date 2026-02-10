const express = require('express');
const router = express.Router();
const pool = require('../config/database');

// Dashboard stats
router.get('/dashboard', async (req, res) => {
  try {
    // Total users
    const totalUsersResult = await pool.query('SELECT COUNT(*) as count FROM users');
    const totalUsers = parseInt(totalUsersResult.rows[0].count);

    // Active users
    const activeUsersResult = await pool.query('SELECT COUNT(*) as count FROM users WHERE is_active = true');
    const activeUsers = parseInt(activeUsersResult.rows[0].count);

    // Total check-ins
    const totalCheckInsResult = await pool.query('SELECT COUNT(*) as count FROM check_ins');
    const totalCheckIns = parseInt(totalCheckInsResult.rows[0].count);

    // Today's check-ins
    const todayCheckInsResult = await pool.query(
      'SELECT COUNT(*) as count FROM check_ins WHERE check_in_date = CURRENT_DATE'
    );
    const todayCheckIns = parseInt(todayCheckInsResult.rows[0].count);

    // Pending alerts (users who haven't checked in for 2+ days)
    const pendingAlertsResult = await pool.query(`
      SELECT COUNT(DISTINCT u.id) as count 
      FROM users u
      LEFT JOIN check_ins c ON u.id = c.user_id AND c.check_in_date >= CURRENT_DATE - INTERVAL '2 days'
      WHERE u.is_active = true 
        AND u.full_name IS NOT NULL 
        AND c.id IS NULL
        AND u.created_at < CURRENT_DATE - INTERVAL '2 days'
    `);
    const pendingAlerts = parseInt(pendingAlertsResult.rows[0].count);

    // Recent check-ins
    const recentCheckInsResult = await pool.query(`
      SELECT 
        c.id,
        c.check_in_date,
        c.check_in_time,
        c.note,
        u.id as user_id,
        u.full_name as user_name,
        u.email as user_email,
        (
          SELECT COUNT(*) FROM check_ins c2 
          WHERE c2.user_id = u.id 
            AND c2.check_in_date <= c.check_in_date
            AND c2.check_in_date > (
              SELECT COALESCE(MAX(check_in_date), '1900-01-01') 
              FROM (
                SELECT check_in_date FROM check_ins WHERE user_id = u.id
                EXCEPT
                SELECT check_in_date + INTERVAL '1 day' FROM check_ins WHERE user_id = u.id
              ) gaps
              WHERE check_in_date < c.check_in_date
            )
        ) as streak
      FROM check_ins c
      JOIN users u ON c.user_id = u.id
      ORDER BY c.check_in_time DESC
      LIMIT 10
    `);

    // Recent users
    const recentUsersResult = await pool.query(`
      SELECT id, email, full_name, avatar_url, created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 5
    `);

    // Weekly stats for chart
    const weeklyStatsResult = await pool.query(`
      SELECT 
        check_in_date as date,
        COUNT(*) as count
      FROM check_ins
      WHERE check_in_date >= CURRENT_DATE - INTERVAL '7 days'
      GROUP BY check_in_date
      ORDER BY check_in_date
    `);

    res.json({
      totalUsers,
      activeUsers,
      totalCheckIns,
      todayCheckIns,
      pendingAlerts,
      recentCheckIns: recentCheckInsResult.rows,
      recentUsers: recentUsersResult.rows,
      checkInsTrend: weeklyStatsResult.rows
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ error: 'Failed to fetch dashboard data' });
  }
});

// Get all users with pagination and filters
router.get('/users', async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', status = 'all' } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (search) {
      whereClause += ` AND (full_name ILIKE $${paramIndex} OR email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (status === 'active') {
      whereClause += ` AND is_active = true`;
    } else if (status === 'inactive') {
      whereClause += ` AND is_active = false`;
    }

    // Get total count
    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM users WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Get users with stats
    const usersResult = await pool.query(`
      SELECT 
        u.id, u.email, u.full_name, u.gender, u.phone, u.avatar_url,
        u.is_active, u.created_at, u.updated_at,
        (SELECT COUNT(*) FROM check_ins WHERE user_id = u.id) as total_check_ins,
        (SELECT MAX(check_in_date) FROM check_ins WHERE user_id = u.id) as last_check_in,
        (SELECT COUNT(*) FROM emergency_contacts WHERE user_id = u.id) as contacts_count
      FROM users u
      WHERE ${whereClause}
      ORDER BY u.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, limit, offset]);

    res.json({
      users: usersResult.rows,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// Get single user with details
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // Get user
    const userResult = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = userResult.rows[0];

    // Get stats
    const statsResult = await pool.query(`
      SELECT 
        (SELECT COUNT(*) FROM check_ins WHERE user_id = $1) as total_check_ins,
        (SELECT MAX(check_in_date) FROM check_ins WHERE user_id = $1) as last_check_in
    `, [id]);

    // Calculate life stats if date_of_birth exists
    let lifeStats = null;
    if (user.date_of_birth) {
      const birthDate = new Date(user.date_of_birth);
      const now = new Date();
      const diffTime = Math.abs(now - birthDate);
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      const diffMonths = Math.floor(diffDays / 30.44);
      const diffYears = Math.floor(diffDays / 365.25);
      
      lifeStats = {
        days_lived: diffDays,
        months_lived: diffMonths,
        years_lived: diffYears
      };
    }

    // Get contacts
    const contactsResult = await pool.query(
      'SELECT * FROM emergency_contacts WHERE user_id = $1 ORDER BY is_primary DESC',
      [id]
    );

    // Get recent check-ins
    const checkInsResult = await pool.query(
      'SELECT * FROM check_ins WHERE user_id = $1 ORDER BY check_in_date DESC LIMIT 20',
      [id]
    );

    // Calculate current streak
    let currentStreak = 0;
    const checkIns = checkInsResult.rows;
    if (checkIns.length > 0) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      let checkDate = new Date(checkIns[0].check_in_date);
      checkDate.setHours(0, 0, 0, 0);
      
      // Check if last check-in is today or yesterday
      const diffDays = Math.floor((today - checkDate) / (1000 * 60 * 60 * 24));
      if (diffDays <= 1) {
        currentStreak = 1;
        for (let i = 1; i < checkIns.length; i++) {
          const prevDate = new Date(checkIns[i - 1].check_in_date);
          const currDate = new Date(checkIns[i].check_in_date);
          const dayDiff = Math.floor((prevDate - currDate) / (1000 * 60 * 60 * 24));
          if (dayDiff === 1) {
            currentStreak++;
          } else {
            break;
          }
        }
      }
    }

    res.json({
      user,
      stats: {
        ...statsResult.rows[0],
        current_streak: currentStreak,
        ...lifeStats
      },
      contacts: contactsResult.rows,
      recentCheckIns: checkInsResult.rows
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

// Update user status
router.patch('/users/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    const result = await pool.query(
      'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [is_active, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
});

// Delete user permanently
router.delete('/users/:id', async (req, res) => {
  const client = await pool.connect();
  try {
    const { id } = req.params;

    // Start transaction
    await client.query('BEGIN');

    // Check if user exists
    const userResult = await client.query('SELECT id FROM users WHERE id = $1', [id]);
    if (userResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'User not found' });
    }

    // Delete related data
    await client.query('DELETE FROM check_ins WHERE user_id = $1', [id]);
    await client.query('DELETE FROM emergency_alerts WHERE user_id = $1', [id]);
    await client.query('DELETE FROM emergency_contacts WHERE user_id = $1', [id]);
    await client.query('DELETE FROM notification_logs WHERE user_id = $1', [id]);

    // Delete user
    await client.query('DELETE FROM users WHERE id = $1', [id]);

    // Commit transaction
    await client.query('COMMIT');

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Delete user error:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  } finally {
    client.release();
  }
});

// Get all check-ins
router.get('/checkins', async (req, res) => {
  try {
    const { page = 1, limit = 20, user_id, search, date, date_from, date_to } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (user_id) {
      whereClause += ` AND c.user_id = $${paramIndex}`;
      params.push(user_id);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (date) {
      whereClause += ` AND c.check_in_date = $${paramIndex}`;
      params.push(date);
      paramIndex++;
    }

    if (date_from) {
      whereClause += ` AND c.check_in_date >= $${paramIndex}`;
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      whereClause += ` AND c.check_in_date <= $${paramIndex}`;
      params.push(date_to);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM check_ins c JOIN users u ON c.user_id = u.id WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Stats
    const totalCheckInsResult = await pool.query('SELECT COUNT(*) as count FROM check_ins');
    const todayCheckInsResult = await pool.query(
      'SELECT COUNT(*) as count FROM check_ins WHERE check_in_date = CURRENT_DATE'
    );
    const avgTimeResult = await pool.query(`
      SELECT TO_CHAR(AVG(check_in_time::time), 'HH24:MI') as avg_time FROM check_ins
    `);

    // Get available dates for filter (last 30 days)
    const datesResult = await pool.query(`
      SELECT DISTINCT check_in_date::text 
      FROM check_ins 
      WHERE check_in_date >= CURRENT_DATE - INTERVAL '30 days'
      ORDER BY check_in_date DESC
    `);

    const checkInsResult = await pool.query(`
      SELECT 
        c.*,
        u.full_name as user_name,
        u.email as user_email,
        (
          SELECT COUNT(*) FROM check_ins c2 
          WHERE c2.user_id = c.user_id 
            AND c2.check_in_date <= c.check_in_date
            AND c2.check_in_date > (
              SELECT COALESCE(MAX(check_in_date), '1900-01-01'::date) 
              FROM (
                SELECT check_in_date FROM check_ins WHERE user_id = c.user_id
                EXCEPT
                SELECT (check_in_date + INTERVAL '1 day')::date FROM check_ins WHERE user_id = c.user_id
              ) gaps
              WHERE check_in_date < c.check_in_date
            )
        ) as streak
      FROM check_ins c
      JOIN users u ON c.user_id = u.id
      WHERE ${whereClause}
      ORDER BY c.check_in_time DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, limit, offset]);

    res.json({
      checkIns: checkInsResult.rows,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      stats: {
        total: parseInt(totalCheckInsResult.rows[0].count),
        today: parseInt(todayCheckInsResult.rows[0].count),
        averageTime: avgTimeResult.rows[0].avg_time || '08:00'
      },
      availableDates: datesResult.rows.map(r => r.check_in_date)
    });
  } catch (error) {
    console.error('Get check-ins error:', error);
    res.status(500).json({ error: 'Failed to fetch check-ins' });
  }
});

// Get emergency alerts
router.get('/alerts', async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'all', search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (status === 'pending') {
      whereClause += ' AND ea.email_sent = false';
    } else if (status === 'sent') {
      whereClause += ' AND ea.email_sent = true';
    }

    if (search) {
      whereClause += ` AND (u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR ec.name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM emergency_alerts ea 
       JOIN users u ON ea.user_id = u.id 
       JOIN emergency_contacts ec ON ea.contact_id = ec.id 
       WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Stats
    const totalAlertsResult = await pool.query('SELECT COUNT(*) as count FROM emergency_alerts');
    const pendingAlertsResult = await pool.query('SELECT COUNT(*) as count FROM emergency_alerts WHERE email_sent = false');
    const sentAlertsResult = await pool.query('SELECT COUNT(*) as count FROM emergency_alerts WHERE email_sent = true');

    const alertsResult = await pool.query(`
      SELECT 
        ea.*,
        u.full_name as user_name,
        u.email as user_email,
        ec.name as contact_name,
        ec.email as contact_email,
        ec.relationship as contact_relationship
      FROM emergency_alerts ea
      JOIN users u ON ea.user_id = u.id
      JOIN emergency_contacts ec ON ea.contact_id = ec.id
      WHERE ${whereClause}
      ORDER BY ea.created_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, limit, offset]);

    res.json({
      alerts: alertsResult.rows,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      stats: {
        total: parseInt(totalAlertsResult.rows[0].count),
        pending: parseInt(pendingAlertsResult.rows[0].count),
        sent: parseInt(sentAlertsResult.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Get alerts error:', error);
    res.status(500).json({ error: 'Failed to fetch alerts' });
  }
});

// Send emergency alert manually (new endpoint)
router.post('/alerts/send', async (req, res) => {
  try {
    const { user_id, contact_email } = req.body;
    const NotificationService = require('../services/NotificationService');

    // Get user and contact details
    const userResult = await pool.query('SELECT * FROM users WHERE id = $1', [user_id]);
    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const contactResult = await pool.query(
      'SELECT * FROM emergency_contacts WHERE user_id = $1 AND email = $2',
      [user_id, contact_email]
    );
    if (contactResult.rows.length === 0) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const user = userResult.rows[0];
    const contact = contactResult.rows[0];

    // Calculate days missed
    const lastCheckInResult = await pool.query(
      'SELECT MAX(check_in_date) as last_date FROM check_ins WHERE user_id = $1',
      [user_id]
    );
    const lastCheckIn = lastCheckInResult.rows[0].last_date;
    const daysMissed = lastCheckIn 
      ? Math.floor((new Date() - new Date(lastCheckIn)) / (1000 * 60 * 60 * 24))
      : 0;

    // Send email
    await NotificationService.sendEmergencyEmail(
      contact.email,
      contact.name,
      user.full_name || user.email,
      daysMissed
    );

    // Create or update alert record
    const existingAlert = await pool.query(
      'SELECT id FROM emergency_alerts WHERE user_id = $1 AND contact_id = $2 AND email_sent = false',
      [user_id, contact.id]
    );

    if (existingAlert.rows.length > 0) {
      await pool.query(
        'UPDATE emergency_alerts SET email_sent = true, email_sent_at = NOW() WHERE id = $1',
        [existingAlert.rows[0].id]
      );
    } else {
      await pool.query(`
        INSERT INTO emergency_alerts (user_id, contact_id, days_missed, email_sent, email_sent_at)
        VALUES ($1, $2, $3, true, NOW())
      `, [user_id, contact.id, daysMissed]);
    }

    res.json({ success: true, message: 'Emergency email sent successfully' });
  } catch (error) {
    console.error('Send alert error:', error);
    res.status(500).json({ error: 'Failed to send alert' });
  }
});

// Send emergency alert manually
router.post('/alerts/:id/send', async (req, res) => {
  try {
    const { id } = req.params;
    const NotificationService = require('../services/NotificationService');

    // Get alert details
    const alertResult = await pool.query(`
      SELECT 
        ea.*,
        u.full_name as user_name,
        u.email as user_email,
        ec.name as contact_name,
        ec.email as contact_email
      FROM emergency_alerts ea
      JOIN users u ON ea.user_id = u.id
      JOIN emergency_contacts ec ON ea.contact_id = ec.id
      WHERE ea.id = $1
    `, [id]);

    if (alertResult.rows.length === 0) {
      return res.status(404).json({ error: 'Alert not found' });
    }

    const alert = alertResult.rows[0];

    // Send email
    await NotificationService.sendEmergencyEmail(
      alert.contact_email,
      alert.contact_name,
      alert.user_name,
      alert.days_missed
    );

    // Update alert status
    await pool.query(
      'UPDATE emergency_alerts SET email_sent = true, email_sent_at = NOW() WHERE id = $1',
      [id]
    );

    res.json({ success: true, message: 'Emergency email sent successfully' });
  } catch (error) {
    console.error('Send alert error:', error);
    res.status(500).json({ error: 'Failed to send alert' });
  }
});

// Get notification logs
router.get('/notifications', async (req, res) => {
  try {
    const { page = 1, limit = 20, user_id, type, search } = req.query;
    const offset = (page - 1) * limit;

    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (user_id) {
      whereClause += ` AND n.user_id = $${paramIndex}`;
      params.push(user_id);
      paramIndex++;
    }

    if (type) {
      whereClause += ` AND n.type = $${paramIndex}`;
      params.push(type);
      paramIndex++;
    }

    if (search) {
      whereClause += ` AND (u.full_name ILIKE $${paramIndex} OR u.email ILIKE $${paramIndex} OR n.message ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    const countResult = await pool.query(
      `SELECT COUNT(*) as count FROM notification_logs n JOIN users u ON n.user_id = u.id WHERE ${whereClause}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    // Stats
    const totalLogsResult = await pool.query('SELECT COUNT(*) as count FROM notification_logs');
    const reminderLogsResult = await pool.query("SELECT COUNT(*) as count FROM notification_logs WHERE type = 'reminder'");
    const warningLogsResult = await pool.query("SELECT COUNT(*) as count FROM notification_logs WHERE type = 'warning'");
    const emergencyLogsResult = await pool.query("SELECT COUNT(*) as count FROM notification_logs WHERE type = 'emergency_email'");

    const logsResult = await pool.query(`
      SELECT 
        n.*,
        u.full_name as user_name,
        u.email as user_email
      FROM notification_logs n
      JOIN users u ON n.user_id = u.id
      WHERE ${whereClause}
      ORDER BY n.sent_at DESC
      LIMIT $${paramIndex} OFFSET $${paramIndex + 1}
    `, [...params, limit, offset]);

    res.json({
      logs: logsResult.rows,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit),
      stats: {
        total: parseInt(totalLogsResult.rows[0].count),
        reminder: parseInt(reminderLogsResult.rows[0].count),
        warning: parseInt(warningLogsResult.rows[0].count),
        emergency: parseInt(emergencyLogsResult.rows[0].count)
      }
    });
  } catch (error) {
    console.error('Get notifications error:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Send FCM notification to one or multiple users (admin)
router.post('/notifications/send-fcm', async (req, res) => {
  try {
    const { user_ids, send_to_all, title, body, data } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ success: false, message: 'Tiêu đề thông báo là bắt buộc' });
    }

    const NotificationService = require('../services/NotificationService');
    let result;

    if (send_to_all === true) {
      result = await NotificationService.sendFcmToAll(
        title.trim(),
        (body && typeof body === 'string' ? body : '').trim(),
        data && typeof data === 'object' ? data : {}
      );
    } else if (Array.isArray(user_ids) && user_ids.length > 0) {
      const ids = user_ids.map((id) => parseInt(id, 10)).filter((id) => !isNaN(id) && id > 0);
      if (ids.length === 0) {
        return res.status(400).json({ success: false, message: 'Danh sách user_id không hợp lệ' });
      }
      result = await NotificationService.sendFcmToUserIds(
        ids,
        title.trim(),
        (body && typeof body === 'string' ? body : '').trim(),
        data && typeof data === 'object' ? data : {}
      );
    } else {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn "Gửi cho tất cả" hoặc chọn ít nhất một người dùng',
      });
    }

    if (result.error && result.sentCount === 0) {
      return res.status(400).json({
        success: false,
        message: result.error,
        sent_count: 0,
        failed_count: result.failedCount,
        results: result.results,
      });
    }

    res.json({
      success: true,
      message: `Đã gửi ${result.sentCount} thông báo, thất bại ${result.failedCount}`,
      sent_count: result.sentCount,
      failed_count: result.failedCount,
      results: result.results,
    });
  } catch (error) {
    console.error('Send FCM error:', error);
    res.status(500).json({ success: false, message: 'Gửi thông báo FCM thất bại', error: error.message });
  }
});

// Export users to CSV
router.get('/export/users', async (req, res) => {
  try {
    const usersResult = await pool.query(`
      SELECT 
        u.id, u.email, u.full_name, u.gender, u.phone, u.date_of_birth,
        u.is_active, u.created_at,
        (SELECT COUNT(*) FROM check_ins WHERE user_id = u.id) as total_check_ins,
        (SELECT MAX(check_in_date) FROM check_ins WHERE user_id = u.id) as last_check_in,
        (SELECT COUNT(*) FROM emergency_contacts WHERE user_id = u.id) as contacts_count
      FROM users u
      ORDER BY u.created_at DESC
    `);

    // Create CSV content
    const headers = ['ID', 'Email', 'Họ tên', 'Giới tính', 'SĐT', 'Ngày sinh', 'Trạng thái', 'Ngày đăng ký', 'Tổng check-in', 'Check-in gần nhất', 'Số người thân'];
    const rows = usersResult.rows.map(u => [
      u.id,
      u.email,
      u.full_name || '',
      u.gender === 'male' ? 'Nam' : u.gender === 'female' ? 'Nữ' : u.gender === 'other' ? 'Khác' : '',
      u.phone || '',
      u.date_of_birth ? new Date(u.date_of_birth).toLocaleDateString('vi-VN') : '',
      u.is_active ? 'Hoạt động' : 'Vô hiệu',
      new Date(u.created_at).toLocaleDateString('vi-VN'),
      u.total_check_ins,
      u.last_check_in ? new Date(u.last_check_in).toLocaleDateString('vi-VN') : '',
      u.contacts_count
    ]);

    // Add BOM for UTF-8
    const BOM = '\uFEFF';
    const csvContent = BOM + [headers.join(','), ...rows.map(r => r.map(cell => `"${cell}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=users_export.csv');
    res.send(csvContent);
  } catch (error) {
    console.error('Export users error:', error);
    res.status(500).json({ error: 'Failed to export users' });
  }
});

// Export check-ins to CSV
router.get('/export/checkins', async (req, res) => {
  try {
    const { date_from, date_to } = req.query;
    
    let whereClause = '1=1';
    const params = [];
    let paramIndex = 1;

    if (date_from) {
      whereClause += ` AND c.check_in_date >= $${paramIndex}`;
      params.push(date_from);
      paramIndex++;
    }

    if (date_to) {
      whereClause += ` AND c.check_in_date <= $${paramIndex}`;
      params.push(date_to);
      paramIndex++;
    }

    const checkInsResult = await pool.query(`
      SELECT 
        c.id, c.check_in_date, c.check_in_time, c.note,
        u.email, u.full_name
      FROM check_ins c
      JOIN users u ON c.user_id = u.id
      WHERE ${whereClause}
      ORDER BY c.check_in_time DESC
    `, params);

    // Create CSV content
    const headers = ['ID', 'Ngày', 'Thời gian', 'Email', 'Họ tên', 'Ghi chú'];
    const rows = checkInsResult.rows.map(c => [
      c.id,
      new Date(c.check_in_date).toLocaleDateString('vi-VN'),
      c.check_in_time ? c.check_in_time.slice(0, 5) : '',
      c.email,
      c.full_name || '',
      c.note || ''
    ]);

    // Add BOM for UTF-8
    const BOM = '\uFEFF';
    const csvContent = BOM + [headers.join(','), ...rows.map(r => r.map(cell => `"${cell}"`).join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename=checkins_export.csv');
    res.send(csvContent);
  } catch (error) {
    console.error('Export check-ins error:', error);
    res.status(500).json({ error: 'Failed to export check-ins' });
  }
});

// ==================== SETTINGS ROUTES ====================

// Get all settings
router.get('/settings', async (req, res) => {
  try {
    const settingsResult = await pool.query(
      'SELECT key, value, description FROM system_settings ORDER BY key'
    );
    
    // Convert array to object for easier access
    const settings = {};
    settingsResult.rows.forEach(row => {
      settings[row.key] = {
        value: row.value,
        description: row.description
      };
    });

    // Get system info
    const dbVersionResult = await pool.query('SELECT version()');
    const dbVersion = dbVersionResult.rows[0].version.split(' ')[1] || 'Unknown';

    // Check database connection status
    let dbStatus = 'connected';
    let dbPing = 0;
    try {
      const start = Date.now();
      await pool.query('SELECT 1');
      dbPing = Date.now() - start;
    } catch {
      dbStatus = 'disconnected';
    }

    // Check email configuration
    const emailConfigured = !!(process.env.EMAIL_USER && process.env.EMAIL_PASSWORD);

    res.json({
      settings,
      systemInfo: {
        adminVersion: settings.admin_version?.value || '1.0.0',
        apiVersion: settings.api_version?.value || '1.0.0',
        database: {
          type: 'PostgreSQL',
          version: dbVersion,
          status: dbStatus,
          ping: dbPing
        },
        email: {
          configured: emailConfigured,
          host: process.env.EMAIL_HOST || settings.smtp_host?.value || 'smtp.gmail.com',
          port: process.env.EMAIL_PORT || settings.smtp_port?.value || '587'
        },
        apiUrl: process.env.API_URL || 'http://localhost:3000/api'
      }
    });
  } catch (error) {
    console.error('Get settings error:', error);
    res.status(500).json({ error: 'Failed to fetch settings' });
  }
});

// Update a single setting
router.patch('/settings/:key', async (req, res) => {
  try {
    const { key } = req.params;
    const { value } = req.body;

    // Validate key exists
    const existingResult = await pool.query(
      'SELECT * FROM system_settings WHERE key = $1',
      [key]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({ error: 'Setting not found' });
    }

    // Update the setting
    const updateResult = await pool.query(
      'UPDATE system_settings SET value = $1, updated_at = NOW() WHERE key = $2 RETURNING *',
      [value, key]
    );

    res.json({ 
      success: true, 
      setting: updateResult.rows[0] 
    });
  } catch (error) {
    console.error('Update setting error:', error);
    res.status(500).json({ error: 'Failed to update setting' });
  }
});

// Update multiple settings at once
router.put('/settings', async (req, res) => {
  try {
    const { settings } = req.body;

    if (!settings || typeof settings !== 'object') {
      return res.status(400).json({ error: 'Settings object is required' });
    }

    const updatedSettings = [];

    for (const [key, value] of Object.entries(settings)) {
      const result = await pool.query(
        `INSERT INTO system_settings (key, value) 
         VALUES ($1, $2) 
         ON CONFLICT (key) 
         DO UPDATE SET value = $2, updated_at = NOW() 
         RETURNING *`,
        [key, value]
      );
      updatedSettings.push(result.rows[0]);
    }

    res.json({ 
      success: true, 
      settings: updatedSettings 
    });
  } catch (error) {
    console.error('Update settings error:', error);
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Test database connection
router.get('/settings/test/database', async (req, res) => {
  try {
    const start = Date.now();
    await pool.query('SELECT 1');
    const ping = Date.now() - start;
    
    const versionResult = await pool.query('SELECT version()');
    
    res.json({
      status: 'connected',
      ping,
      version: versionResult.rows[0].version
    });
  } catch (error) {
    res.json({
      status: 'disconnected',
      error: error.message
    });
  }
});

// Test email configuration
router.post('/settings/test/email', async (req, res) => {
  try {
    const { testEmail } = req.body;
    
    if (!testEmail) {
      return res.status(400).json({ error: 'Test email address is required' });
    }

    const transporter = require('../config/email');
    
    await transporter.sendMail({
      from: `"Die or Live Test" <${process.env.EMAIL_USER}>`,
      to: testEmail,
      subject: '🧪 Test Email từ Die or Live Admin',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #e91e63;">✅ Email Test Thành Công!</h1>
          <p>Đây là email test từ hệ thống <strong>Die or Live Admin</strong>.</p>
          <p>Nếu bạn nhận được email này, cấu hình SMTP đang hoạt động tốt.</p>
          <hr style="margin: 20px 0;">
          <p style="color: #666; font-size: 12px;">
            Gửi lúc: ${new Date().toLocaleString('vi-VN')}
          </p>
        </div>
      `
    });

    res.json({ 
      success: true, 
      message: 'Email test đã được gửi thành công!' 
    });
  } catch (error) {
    console.error('Test email error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

module.exports = router;
