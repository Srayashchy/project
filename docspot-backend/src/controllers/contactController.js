const pool = require('../db/pool');

// POST /api/contact — submit a contact / listing request
async function submitContact(req, res) {
  const { name, email, phone, specialty, message } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Name is required.' });
  }

  try {
    const result = await pool.query(
      `INSERT INTO contact_messages (name, email, phone, specialty, message)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`,
      [name, email || null, phone || null, specialty || null, message || null]
    );

    res.status(201).json({
      message: 'Message sent! We will get back to you within 24 hours.',
      id: result.rows[0].id
    });
  } catch (err) {
    console.error('Contact submit error:', err.message);
    res.status(500).json({ error: 'Server error. Please try again.' });
  }
}

// GET /api/contact — get all messages (admin only)
async function getAllMessages(req, res) {
  try {
    const result = await pool.query(
      'SELECT * FROM contact_messages ORDER BY created_at DESC'
    );
    res.json({ count: result.rows.length, messages: result.rows });
  } catch (err) {
    console.error('GetMessages error:', err.message);
    res.status(500).json({ error: 'Server error.' });
  }
}

module.exports = { submitContact, getAllMessages };
