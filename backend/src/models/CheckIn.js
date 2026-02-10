const pool = require('../config/database');

class CheckIn {
  static async findByUserAndDate(userId, date) {
    const result = await pool.query(
      'SELECT * FROM check_ins WHERE user_id = $1 AND check_in_date = $2',
      [userId, date]
    );
    return result.rows[0];
  }

  static async findTodayByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM check_ins WHERE user_id = $1 AND check_in_date = CURRENT_DATE',
      [userId]
    );
    return result.rows[0];
  }

  static async findByUserId(userId, limit = 30) {
    const result = await pool.query(
      'SELECT * FROM check_ins WHERE user_id = $1 ORDER BY check_in_date DESC LIMIT $2',
      [userId, limit]
    );
    return result.rows;
  }

  static async create(checkInData) {
    const { user_id, note } = checkInData;
    
    // Check if already checked in today
    const existing = await this.findTodayByUserId(user_id);
    if (existing) {
      return { ...existing, already_checked_in: true };
    }

    const result = await pool.query(
      `INSERT INTO check_ins (user_id, check_in_date, note)
       VALUES ($1, CURRENT_DATE, $2)
       RETURNING *`,
      [user_id, note]
    );
    return result.rows[0];
  }

  static async getStreak(userId) {
    const result = await pool.query(`
      WITH consecutive_days AS (
        SELECT 
          check_in_date,
          check_in_date - (ROW_NUMBER() OVER (ORDER BY check_in_date DESC))::int AS grp
        FROM check_ins
        WHERE user_id = $1
        ORDER BY check_in_date DESC
      )
      SELECT COUNT(*) as streak
      FROM consecutive_days
      WHERE grp = (SELECT grp FROM consecutive_days WHERE check_in_date = CURRENT_DATE)
    `, [userId]);
    
    return parseInt(result.rows[0]?.streak || 0);
  }

  static async getTotalCheckIns(userId) {
    const result = await pool.query(
      'SELECT COUNT(*) as total FROM check_ins WHERE user_id = $1',
      [userId]
    );
    return parseInt(result.rows[0]?.total || 0);
  }

  static async getLastCheckIn(userId) {
    const result = await pool.query(
      'SELECT * FROM check_ins WHERE user_id = $1 ORDER BY check_in_date DESC LIMIT 1',
      [userId]
    );
    return result.rows[0];
  }

  static async getDaysSinceLastCheckIn(userId) {
    const result = await pool.query(`
      SELECT CURRENT_DATE - MAX(check_in_date) as days_since
      FROM check_ins
      WHERE user_id = $1
    `, [userId]);
    return result.rows[0]?.days_since || null;
  }
}

module.exports = CheckIn;
