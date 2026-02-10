const pool = require('../config/database');

class EmergencyContact {
  static async findByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM emergency_contacts WHERE user_id = $1 ORDER BY is_primary DESC, created_at ASC',
      [userId]
    );
    return result.rows;
  }

  static async findById(id) {
    const result = await pool.query(
      'SELECT * FROM emergency_contacts WHERE id = $1',
      [id]
    );
    return result.rows[0];
  }

  static async findPrimaryByUserId(userId) {
    const result = await pool.query(
      'SELECT * FROM emergency_contacts WHERE user_id = $1 AND is_primary = true',
      [userId]
    );
    return result.rows[0];
  }

  static async create(contactData) {
    const { user_id, name, relationship, email, phone, is_primary } = contactData;
    
    // If this is primary, unset other primary contacts
    if (is_primary) {
      await pool.query(
        'UPDATE emergency_contacts SET is_primary = false WHERE user_id = $1',
        [user_id]
      );
    }

    const result = await pool.query(
      `INSERT INTO emergency_contacts (user_id, name, relationship, email, phone, is_primary)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [user_id, name, relationship, email, phone, is_primary || false]
    );
    return result.rows[0];
  }

  static async update(id, contactData) {
    const { name, relationship, email, phone, is_primary } = contactData;
    
    // Get current contact to check user_id
    const current = await this.findById(id);
    if (!current) return null;

    // If setting as primary, unset other primary contacts
    if (is_primary) {
      await pool.query(
        'UPDATE emergency_contacts SET is_primary = false WHERE user_id = $1 AND id != $2',
        [current.user_id, id]
      );
    }

    const result = await pool.query(
      `UPDATE emergency_contacts 
       SET name = COALESCE($1, name),
           relationship = COALESCE($2, relationship),
           email = COALESCE($3, email),
           phone = COALESCE($4, phone),
           is_primary = COALESCE($5, is_primary)
       WHERE id = $6
       RETURNING *`,
      [name, relationship, email, phone, is_primary, id]
    );
    return result.rows[0];
  }

  static async delete(id) {
    const result = await pool.query(
      'DELETE FROM emergency_contacts WHERE id = $1 RETURNING *',
      [id]
    );
    return result.rows[0];
  }
}

module.exports = EmergencyContact;
