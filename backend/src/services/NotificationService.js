const admin = require('../config/firebase');
const transporter = require('../config/email');
const User = require('../models/User');
const EmergencyContact = require('../models/EmergencyContact');
const pool = require('../config/database');

class NotificationService {
  // Send push notification via Firebase (single token)
  static async sendPushNotification(fcmToken, title, body, data = {}) {
    if (!admin.apps.length || !fcmToken) {
      console.warn('Firebase not initialized or no FCM token');
      return null;
    }

    try {
      const message = {
        token: fcmToken,
        notification: {
          title,
          body,
        },
        data: {
          ...data,
          click_action: 'FLUTTER_NOTIFICATION_CLICK',
        },
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'die_or_live_channel',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await admin.messaging().send(message);
      console.log('Push notification sent:', response);
      return response;
    } catch (error) {
      console.error('Error sending push notification:', error);
      return null;
    }
  }

  /**
   * Send FCM to one or multiple users (by user IDs).
   * Returns { sentCount, failedCount, results: [{ userId, success, error? }] }
   */
  static async sendFcmToUserIds(userIds, title, body, data = {}) {
    if (!admin.apps.length) {
      return { sentCount: 0, failedCount: 0, results: [], error: 'Firebase chưa được cấu hình' };
    }

    const pool = require('../config/database');
    const placeholders = userIds.map((_, i) => `$${i + 1}`).join(',');
    const result = await pool.query(
      `SELECT id, fcm_token, full_name, email FROM users WHERE id IN (${placeholders}) AND is_active = true`,
      userIds
    );
    const users = result.rows;
    const tokensWithUser = users
      .filter((u) => u.fcm_token && u.fcm_token.trim())
      .map((u) => ({ userId: u.id, token: u.fcm_token, name: u.full_name || u.email }));

    if (tokensWithUser.length === 0) {
      return {
        sentCount: 0,
        failedCount: users.length,
        results: users.map((u) => ({
          userId: u.id,
          success: false,
          error: 'Không có FCM token',
        })),
      };
    }

    const tokens = tokensWithUser.map((t) => t.token);
    const dataPayload = {
      ...data,
      type: data.type || 'admin_fcm',
      click_action: 'FLUTTER_NOTIFICATION_CLICK',
    };
    // Ensure all values are strings for FCM data
    Object.keys(dataPayload).forEach((k) => {
      if (typeof dataPayload[k] !== 'string') dataPayload[k] = String(dataPayload[k]);
    });

    try {
      const multicastMessage = {
        notification: { title, body },
        data: dataPayload,
        tokens,
        android: {
          priority: 'high',
          notification: {
            sound: 'default',
            channelId: 'die_or_live_channel',
          },
        },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
            },
          },
        },
      };

      const response = await admin.messaging().sendEachForMulticast(multicastMessage);
      const results = [];
      tokensWithUser.forEach((t, idx) => {
        const success = response.responses[idx].success;
        const error = response.responses[idx].error ? response.responses[idx].error.message : null;
        results.push({ userId: t.userId, success, error });
        if (success) {
          this.logNotification(t.userId, 'admin_fcm', body).catch(() => {});
        }
      });

      return {
        sentCount: response.successCount,
        failedCount: response.failureCount,
        results,
      };
    } catch (error) {
      console.error('Error sending FCM multicast:', error);
      return {
        sentCount: 0,
        failedCount: tokensWithUser.length,
        results: tokensWithUser.map((t) => ({ userId: t.userId, success: false, error: error.message })),
        error: error.message,
      };
    }
  }

  /**
   * Send FCM to all active users that have FCM token.
   */
  static async sendFcmToAll(title, body, data = {}) {
    const pool = require('../config/database');
    const result = await pool.query(
      `SELECT id FROM users WHERE is_active = true AND fcm_token IS NOT NULL AND TRIM(fcm_token) != ''`
    );
    const userIds = result.rows.map((r) => r.id);
    if (userIds.length === 0) {
      return { sentCount: 0, failedCount: 0, results: [], error: 'Không có người dùng nào có FCM token' };
    }
    return this.sendFcmToUserIds(userIds, title, body, data);
  }

  // Send reminder notification
  static async sendReminderNotification(user) {
    const title = '⏰ Điểm danh thôi!';
    const body = 'Đã đến giờ điểm danh rồi. Hãy vào app để xác nhận bạn vẫn khỏe mạnh nhé!';
    
    await this.sendPushNotification(user.fcm_token, title, body, {
      type: 'reminder',
      user_id: user.id.toString(),
    });

    // Log notification
    await this.logNotification(user.id, 'reminder', body);
  }

  // Send warning notification (hasn't checked in today)
  static async sendWarningNotification(user) {
    const title = '⚠️ Bạn chưa điểm danh hôm nay!';
    const body = 'Hãy vào app ngay để điểm danh. Nếu không điểm danh sau 2 ngày, email sẽ được gửi đến người thân.';
    
    await this.sendPushNotification(user.fcm_token, title, body, {
      type: 'warning',
      user_id: user.id.toString(),
    });

    await this.logNotification(user.id, 'warning', body);
  }

  // Send emergency email to contacts
  // Can be called with (user, contact, daysMissed) or (contactEmail, contactName, userName, daysMissed)
  static async sendEmergencyEmail(userOrEmail, contactOrName, daysMissedOrUserName, daysMissedParam) {
    let contactEmail, contactName, userName, userEmail, userPhone, daysMissed;
    
    // Determine which calling convention is being used
    if (typeof userOrEmail === 'object') {
      // Called with (user, contact, daysMissed)
      const user = userOrEmail;
      const contact = contactOrName;
      daysMissed = daysMissedOrUserName;
      
      contactEmail = contact.email;
      contactName = contact.name;
      userName = user.full_name || user.email;
      userEmail = user.email;
      userPhone = user.phone;
    } else {
      // Called with (contactEmail, contactName, userName, daysMissed)
      contactEmail = userOrEmail;
      contactName = contactOrName;
      userName = daysMissedOrUserName;
      daysMissed = daysMissedParam;
      userEmail = null;
      userPhone = null;
    }
    
    const mailOptions = {
      from: `"Die or Live App" <${process.env.EMAIL_USER}>`,
      to: contactEmail,
      subject: `🚨 CẢNH BÁO: ${userName} không điểm danh ${daysMissed} ngày`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h1 style="color: #e74c3c;">🚨 Thông báo khẩn cấp</h1>
          <p>Xin chào <strong>${contactName}</strong>,</p>
          <p>Đây là email tự động từ ứng dụng <strong>Die or Live</strong>.</p>
          <div style="background-color: #fff3cd; border: 1px solid #ffc107; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <p style="margin: 0; color: #856404;">
              <strong>${userName}</strong> (người thân của bạn) 
              đã không điểm danh trong ứng dụng trong <strong>${daysMissed} ngày</strong>.
            </p>
          </div>
          <p>Xin hãy liên hệ với họ để đảm bảo rằng họ vẫn an toàn:</p>
          <ul>
            ${userEmail ? `<li>Email: ${userEmail}</li>` : ''}
            ${userPhone ? `<li>Điện thoại: ${userPhone}</li>` : ''}
          </ul>
          <p>Đây có thể là do họ quên điểm danh hoặc có vấn đề gì đó. Xin hãy kiểm tra.</p>
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            Email này được gửi tự động từ ứng dụng Die or Live. 
            Nếu bạn nhận được email này nhầm, xin vui lòng bỏ qua.
          </p>
        </div>
      `,
    };
      

    try {
      await transporter.sendMail(mailOptions);
      console.log(`Emergency email sent to ${contactEmail} for user ${userName}`);
      
      await this.logNotification(null, 'emergency_email', `Email sent to ${contactEmail} for ${userName}`);
      
      return true;
    } catch (error) {
      console.error('Error sending emergency email:', error);
      return false;
    }
  }

  // Log notification to database
  static async logNotification(userId, type, message) {
    try {
      if (userId) {
        await pool.query(
          'INSERT INTO notification_logs (user_id, type, message) VALUES ($1, $2, $3)',
          [userId, type, message]
        );
      }
    } catch (error) {
      console.error('Error logging notification:', error);
    }
  }

  // Check and send reminders for all users
  static async checkAndSendReminders() {
    const usersWithoutCheckIn = await User.getUsersWithoutCheckInToday();
    
    for (const user of usersWithoutCheckIn) {
      if (user.fcm_token) {
        await this.sendReminderNotification(user);
      }
    }
    
    console.log(`Sent reminders to ${usersWithoutCheckIn.length} users`);
  }

  // Check for emergency situations (no check-in for 2+ days)
  static async checkEmergencySituations() {
    const usersAtRisk = await User.getUsersWithoutCheckInForDays(2);
    
    for (const user of usersAtRisk) {
      // Check if we already sent alert today
      const existingAlert = await pool.query(
        `SELECT * FROM emergency_alerts 
         WHERE user_id = $1 AND DATE(created_at) = CURRENT_DATE`,
        [user.id]
      );

      if (existingAlert.rows.length > 0) {
        continue; // Already sent alert today
      }

      // Get emergency contacts
      const contacts = await EmergencyContact.findByUserId(user.id);
      
      for (const contact of contacts) {
        await this.sendEmergencyEmail(user, contact, user.last_check_in ? 
          Math.floor((Date.now() - new Date(user.last_check_in)) / (1000 * 60 * 60 * 24)) : 
          'nhiều'
        );
      }

      // Also send warning push notification to user
      if (user.fcm_token) {
        await this.sendPushNotification(
          user.fcm_token,
          '🚨 Email đã được gửi!',
          'Bạn chưa điểm danh quá lâu. Email cảnh báo đã được gửi đến người thân.',
          { type: 'emergency_alert' }
        );
      }
    }

    console.log(`Checked ${usersAtRisk.length} users for emergency situations`);
  }
}

module.exports = NotificationService;
