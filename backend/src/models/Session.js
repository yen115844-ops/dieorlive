const pool = require('../config/database');

class Session {
  // Tạo session mới
  static async create(sessionData) {
    const { user_id, token_id, device_info, ip_address } = sessionData;
    const result = await pool.query(
      `INSERT INTO user_sessions (user_id, token_id, device_info, ip_address)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [user_id, token_id, device_info, ip_address]
    );
    return result.rows[0];
  }

  // Tìm session theo token_id
  static async findByTokenId(tokenId) {
    const result = await pool.query(
      'SELECT * FROM user_sessions WHERE token_id = $1 AND is_active = true',
      [tokenId]
    );
    return result.rows[0];
  }

  // Cập nhật last_used_at
  static async updateLastUsed(tokenId) {
    await pool.query(
      'UPDATE user_sessions SET last_used_at = CURRENT_TIMESTAMP WHERE token_id = $1',
      [tokenId]
    );
  }

  // Vô hiệu hóa session (logout)
  static async invalidate(tokenId) {
    const result = await pool.query(
      'UPDATE user_sessions SET is_active = false WHERE token_id = $1 RETURNING *',
      [tokenId]
    );
    return result.rows[0];
  }

  // Vô hiệu hóa tất cả session của user (logout all devices)
  static async invalidateAllByUserId(userId) {
    const result = await pool.query(
      'UPDATE user_sessions SET is_active = false WHERE user_id = $1 RETURNING *',
      [userId]
    );
    return result.rows;
  }

  // Lấy tất cả session đang hoạt động của user
  static async findActiveByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM user_sessions WHERE user_id = $1 AND is_active = true ORDER BY last_used_at DESC',
      [userId]
    );
    return result.rows;
  }

  // Xóa session cũ không hoạt động (cleanup - có thể chạy định kỳ)
  static async cleanupInactive(daysOld = 30) {
    const result = await pool.query(
      `DELETE FROM user_sessions 
       WHERE is_active = false 
       AND last_used_at < CURRENT_TIMESTAMP - INTERVAL '${daysOld} days'
       RETURNING id`,
      []
    );
    return result.rowCount;
  }
}

module.exports = Session;
