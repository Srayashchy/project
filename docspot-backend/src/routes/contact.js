const express = require('express');
const router = express.Router();
const { submitContact, getAllMessages } = require('../controllers/contactController');
const { authMiddleware, adminOnly } = require('../middleware/auth');

// Public — anyone can submit a contact form
router.post('/', submitContact);

// Admin only — view all messages
router.get('/', authMiddleware, adminOnly, getAllMessages);

module.exports = router;
