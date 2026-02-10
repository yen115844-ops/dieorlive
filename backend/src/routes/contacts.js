const express = require('express');
const router = express.Router();
const EmergencyContact = require('../models/EmergencyContact');
const authMiddleware = require('../middleware/auth');

// Get all emergency contacts
router.get('/', authMiddleware, async (req, res) => {
  try {
    const contacts = await EmergencyContact.findByUserId(req.user.id);
    
    res.json({
      success: true,
      contacts: contacts.map(c => ({
        id: c.id,
        name: c.name,
        relationship: c.relationship,
        email: c.email,
        phone: c.phone,
        is_primary: c.is_primary,
        created_at: c.created_at,
      }))
    });
  } catch (error) {
    console.error('Get contacts error:', error);
    res.status(500).json({ error: 'Failed to get contacts' });
  }
});

// Create emergency contact
router.post('/', authMiddleware, async (req, res) => {
  try {
    const { name, relationship, email, phone, is_primary } = req.body;
    
    if (!name || !email) {
      return res.status(400).json({ error: 'Name and email are required' });
    }

    const contact = await EmergencyContact.create({
      user_id: req.user.id,
      name,
      relationship,
      email,
      phone,
      is_primary: is_primary || false,
    });

    res.status(201).json({
      success: true,
      message: 'Emergency contact created successfully',
      contact: {
        id: contact.id,
        name: contact.name,
        relationship: contact.relationship,
        email: contact.email,
        phone: contact.phone,
        is_primary: contact.is_primary,
      }
    });
  } catch (error) {
    console.error('Create contact error:', error);
    res.status(500).json({ error: 'Failed to create contact' });
  }
});

// Update emergency contact
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, relationship, email, phone, is_primary } = req.body;
    
    // Check if contact belongs to user
    const existingContact = await EmergencyContact.findById(id);
    if (!existingContact || existingContact.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    const contact = await EmergencyContact.update(id, {
      name,
      relationship,
      email,
      phone,
      is_primary,
    });

    res.json({
      success: true,
      message: 'Emergency contact updated successfully',
      contact: {
        id: contact.id,
        name: contact.name,
        relationship: contact.relationship,
        email: contact.email,
        phone: contact.phone,
        is_primary: contact.is_primary,
      }
    });
  } catch (error) {
    console.error('Update contact error:', error);
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// Delete emergency contact
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Check if contact belongs to user
    const existingContact = await EmergencyContact.findById(id);
    if (!existingContact || existingContact.user_id !== req.user.id) {
      return res.status(404).json({ error: 'Contact not found' });
    }

    await EmergencyContact.delete(id);

    res.json({
      success: true,
      message: 'Emergency contact deleted successfully'
    });
  } catch (error) {
    console.error('Delete contact error:', error);
    res.status(500).json({ error: 'Failed to delete contact' });
  }
});

module.exports = router;
