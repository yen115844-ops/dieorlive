const pool = require('../config/database');

class User {
  static async findByFirebaseUid(firebaseUid) {
    const result = await pool.query(
      'SELECT * FROM users WHERE firebase_uid = $1',
      [firebaseUid]
    );
    return result.rows[0];
  }

  static async findByEmail(email) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );
    return result.rows[0];
  }

  static async findById(id) {
    const result = await pool.query(
      'SELECT * FROM users WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async create(userData) {
    const { firebase_uid, email, full_name, fcm_token } = userData;
    const result = await pool.query(
      `INSERT INTO users (firebase_uid, email, full_name, fcm_token)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [firebase_uid, email, full_name, fcm_token]
    );
    return result.rows[0];
  }

  static async update(id, userData) {
    const fields = [];
    const values = [];
    let paramCount = 1;

    const allowedFields = [
      'full_name', 'gender', 'date_of_birth', 'phone', 
      'avatar_url', 'fcm_token', 'reminder_time_1', 'reminder_time_2', 'is_active'
    ];

    for (const field of allowedFields) {
      if (userData[field] !== undefined) {
        fields.push(`${field} = $${paramCount}`);
        values.push(userData[field]);
        paramCount++;
      }
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramCount} RETURNING *`,
      values
    );
    return result.rows[0];
  }

  static async updateFcmToken(id, fcmToken) {
    const result = await pool.query(
      'UPDATE users SET fcm_token = $1 WHERE id = $2 RETURNING *',
      [fcmToken, id]
    );
    return result.rows[0];
  }

  static async getAllActiveUsers() {
    const result = await pool.query(
      'SELECT * FROM users WHERE is_active = true'
    );
    return result.rows;
  }

  static async getUsersWithoutCheckInToday() {
    const result = await pool.query(`
      SELECT u.* FROM users u
      LEFT JOIN check_ins c ON u.id = c.user_id AND c.check_in_date = CURRENT_DATE
      WHERE u.is_active = true AND c.id IS NULL
    `);
    return result.rows;
  }

  static async getUsersWithoutCheckInForDays(days) {
    const result = await pool.query(`
      SELECT u.*, 
             (SELECT MAX(check_in_date) FROM check_ins WHERE user_id = u.id) as last_check_in
      FROM users u
      WHERE u.is_active = true
        AND u.id NOT IN (
          SELECT DISTINCT user_id FROM check_ins 
          WHERE check_in_date > CURRENT_DATE - $1
        )
        AND u.date_of_birth IS NOT NULL
    `, [days]);
    return result.rows;
  }
}

module.exports = User;
